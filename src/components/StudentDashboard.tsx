"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  CheckCircle2,
  Download,
  LayoutDashboard,
  QrCode,
  UserX,
} from "lucide-react";
import { apiFetch, downloadReport } from "@/lib/api";
import {
  LeaveRequest,
  NotificationItem,
  StudentSummary,
  User,
} from "@/lib/types";
import { AppShell, NavItem } from "./AppShell";
import { StatusBadge } from "./StatusBadge";

export function StudentDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [qrToken, setQrToken] = useState("");
  const [leaveForm, setLeaveForm] = useState({
    start_date: "",
    end_date: "",
    reason: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setError(null);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadData = useCallback(async () => {
    if (!user.student_id) return;
    try {
      const [sum, lvs, notifs] = await Promise.all([
        apiFetch<StudentSummary>(`/attendance/student/${user.student_id}/summary`),
        apiFetch<LeaveRequest[]>("/leaves"),
        apiFetch<NotificationItem[]>("/notifications"),
      ]);
      setSummary(sum);
      setLeaves(lvs);
      setNotifications(notifs);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [user.student_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQrCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/attendance/qr/checkin", {
        method: "POST",
        body: JSON.stringify({ token: qrToken }),
      });
      setQrToken("");
      flash("Checked in successfully via QR code!");
      loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/leaves", {
        method: "POST",
        body: JSON.stringify(leaveForm),
      });
      setLeaveForm({ start_date: "", end_date: "", reason: "" });
      flash("Leave application submitted");
      loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const navItems: NavItem[] = [
    { id: "overview", label: "My Attendance", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "qr", label: "QR Check-In", icon: <QrCode className="w-4 h-4" /> },
    { id: "leaves", label: "Leave Applications", icon: <Calendar className="w-4 h-4" /> },
    {
      id: "notifications",
      label: "Notifications",
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount,
    },
  ];

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadNotifications={unreadCount}
      onOpenNotifications={() => setActiveTab("notifications")}
      onLogout={onLogout}
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}
      {notice && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {notice}
        </div>
      )}

      {activeTab === "overview" && summary && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                My Attendance Overview
              </h1>
              <p className="text-sm text-slate-500">
                {summary.class_name} - Section {summary.section_name} &bull; Roll No.{" "}
                {summary.roll_no}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport("excel")}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
              <button
                onClick={() => downloadReport("pdf")}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-sm text-slate-500 font-medium">
                Attendance Percentage
              </div>
              <div
                className={`mt-2 text-3xl font-bold ${
                  summary.attendance_percentage >= 75
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}
              >
                {summary.attendance_percentage}%
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Out of {summary.total_days} recorded days
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-sm text-slate-500 font-medium">
                <span>Present Days</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {summary.present_days}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                +{summary.late_days} late, {summary.half_days} half-day
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-sm text-slate-500 font-medium">
                <span>Absent Days</span>
                <UserX className="w-5 h-5 text-rose-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-rose-600">
                {summary.absent_days}
              </div>
              <div className="mt-1 text-xs text-slate-500">Total absences</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="text-sm text-slate-500 font-medium">
                Standing Requirement
              </div>
              <div className="mt-2 text-lg font-bold text-slate-900">
                {summary.attendance_percentage >= 75
                  ? "Good Standing (>=75%)"
                  : "Below 75% Warning"}
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full ${
                    summary.attendance_percentage >= 75
                      ? "bg-emerald-500"
                      : "bg-rose-500"
                  }`}
                  style={{ width: `${summary.attendance_percentage}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3">
                Monthly Breakdown
              </h2>
              <div className="space-y-3">
                {summary.monthly_breakdown.map((m) => (
                  <div
                    key={m.month}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <div className="flex justify-between text-sm font-semibold">
                      <span>{m.month}</span>
                      <span className="text-brand-600">{m.percentage}%</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Present: {m.present} &bull; Absent: {m.absent} &bull; Late:{" "}
                      {m.late}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
              <h2 className="font-semibold text-slate-900 mb-3">
                Daily Attendance History
              </h2>
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Source</th>
                    <th className="px-4 py-2">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.recent_records.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5">{r.date}</td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-2.5 uppercase text-xs text-slate-500">
                        {r.source}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {r.remarks || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "qr" && (
        <div className="max-w-lg bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h1 className="text-xl font-bold text-slate-900">
            Scan / Enter Classroom QR Token
          </h1>
          <p className="text-sm text-slate-500">
            Paste the classroom QR token provided by your teacher to record
            today&apos;s attendance.
          </p>
          <form onSubmit={handleQrCheckin} className="space-y-3">
            <input
              required
              placeholder="e.g. EDUTRACK-1-1-..."
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              Check In Present
            </button>
          </form>
        </div>
      )}

      {activeTab === "leaves" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">Leave Applications</h1>
          <form
            onSubmit={handleApplyLeave}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 max-w-2xl"
          >
            <h2 className="font-semibold text-slate-900">Apply for Leave</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Start Date</label>
                <input
                  required
                  type="date"
                  value={leaveForm.start_date}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, start_date: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">End Date</label>
                <input
                  required
                  type="date"
                  value={leaveForm.end_date}
                  onChange={(e) =>
                    setLeaveForm({ ...leaveForm, end_date: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Reason for leave..."
              value={leaveForm.reason}
              onChange={(e) =>
                setLeaveForm({ ...leaveForm, reason: e.target.value })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
            >
              Submit Leave Request
            </button>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Review Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5">
                      {l.start_date} to {l.end_date}
                    </td>
                    <td className="px-4 py-2.5">{l.reason}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {l.review_note || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
            <button
              onClick={async () => {
                await apiFetch("/notifications/read-all", { method: "POST" });
                loadData();
              }}
              className="text-xs text-brand-600 font-semibold hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-500">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border ${
                    n.is_read
                      ? "bg-white border-slate-200"
                      : "bg-brand-50 border-brand-200"
                  } flex items-start justify-between gap-4`}
                >
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">
                      {n.title}
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                    <div className="text-xs text-slate-400 mt-1">
                      {new Date(n.created_at).toLocaleString()}
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      onClick={async () => {
                        await apiFetch(`/notifications/${n.id}/read`, {
                          method: "PATCH",
                        });
                        loadData();
                      }}
                      className="text-xs text-brand-700 font-semibold shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

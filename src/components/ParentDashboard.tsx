"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  CheckCircle2,
  Download,
  LayoutDashboard,
  UserX,
} from "lucide-react";
import { apiFetch, downloadReport } from "@/lib/api";
import {
  LeaveRequest,
  NotificationItem,
  Student,
  StudentSummary,
  User,
} from "@/lib/types";
import { AppShell, NavItem } from "./AppShell";
import { StatusBadge } from "./StatusBadge";

export function ParentDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [children, setChildren] = useState<Student[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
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

  const loadBase = useCallback(async () => {
    try {
      const [kids, notifs, lvs] = await Promise.all([
        apiFetch<Student[]>("/admin/students"),
        apiFetch<NotificationItem[]>("/notifications"),
        apiFetch<LeaveRequest[]>("/leaves"),
      ]);
      setChildren(kids);
      setNotifications(notifs);
      setLeaves(lvs);
      if (kids.length > 0 && !selectedChildId) {
        setSelectedChildId(kids[0].id);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }, [selectedChildId]);

  const loadChildSummary = useCallback(async () => {
    if (!selectedChildId) return;
    try {
      const sum = await apiFetch<StudentSummary>(
        `/attendance/student/${selectedChildId}/summary`
      );
      setSummary(sum);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [selectedChildId]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    loadChildSummary();
  }, [loadChildSummary]);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChildId) return;
    try {
      await apiFetch("/leaves", {
        method: "POST",
        body: JSON.stringify({
          student_id: selectedChildId,
          ...leaveForm,
        }),
      });
      setLeaveForm({ start_date: "", end_date: "", reason: "" });
      flash("Leave request submitted for your child");
      loadBase();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const navItems: NavItem[] = [
    { id: "overview", label: "Child Attendance", icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: "notifications",
      label: "Absence Alerts",
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount,
    },
    { id: "leaves", label: "Leave Requests", icon: <Calendar className="w-4 h-4" /> },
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
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {notice}
        </div>
      )}

      {/* Child selector bar */}
      {children.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-600">Viewing Child:</span>
            <select
              value={selectedChildId || ""}
              onChange={(e) => setSelectedChildId(Number(e.target.value))}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900"
            >
              {children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.class_name} - {c.section_name}, Roll {c.roll_no})
                </option>
              ))}
            </select>
          </div>
          {selectedChildId && (
            <div className="flex gap-2">
              <button
                onClick={() =>
                  downloadReport("excel", { student_id: selectedChildId })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" /> Monthly Excel
              </button>
              <button
                onClick={() =>
                  downloadReport("pdf", { student_id: selectedChildId })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
              >
                <Download className="w-3.5 h-3.5" /> Monthly PDF
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "overview" && summary && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <div className="text-xs text-slate-500 mt-1">
                {summary.total_days} total school days recorded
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
              <div className="text-xs text-slate-500 mt-1">
                {summary.late_days} late &bull; {summary.half_days} half-day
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
              <div className="text-xs text-slate-500 mt-1">
                {unreadCount} unread alert(s)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-3">
                Monthly Attendance Reports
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
                Recent Attendance Records
              </h2>
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Marked By</th>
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
                      <td className="px-4 py-2.5 text-slate-600">
                        {r.marked_by_name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">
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

      {activeTab === "notifications" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-900">
              Absence &amp; Attendance Alerts
            </h1>
            <button
              onClick={async () => {
                await apiFetch("/notifications/read-all", { method: "POST" });
                loadBase();
              }}
              className="text-xs text-brand-600 font-semibold hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border ${
                  n.is_read
                    ? "bg-white border-slate-200"
                    : "bg-rose-50 border-rose-200"
                } flex items-start justify-between gap-4`}
              >
                <div>
                  <div className="font-semibold text-slate-900 text-sm">
                    {n.title}
                  </div>
                  <p className="text-sm text-slate-700 mt-0.5">{n.message}</p>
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
                      loadBase();
                    }}
                    className="text-xs text-rose-700 font-semibold shrink-0"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "leaves" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Child Leave Requests
          </h1>
          <form
            onSubmit={handleSubmitLeave}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 max-w-xl"
          >
            <h2 className="font-semibold text-slate-900">
              Submit Leave Application
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="date"
                value={leaveForm.start_date}
                onChange={(e) =>
                  setLeaveForm({ ...leaveForm, start_date: e.target.value })
                }
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                type="date"
                value={leaveForm.end_date}
                onChange={(e) =>
                  setLeaveForm({ ...leaveForm, end_date: e.target.value })
                }
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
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
                  <th className="px-4 py-2">Student</th>
                  <th className="px-4 py-2">Dates</th>
                  <th className="px-4 py-2">Reason</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-medium">{l.student_name}</td>
                    <td className="px-4 py-2.5">
                      {l.start_date} to {l.end_date}
                    </td>
                    <td className="px-4 py-2.5">{l.reason}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}

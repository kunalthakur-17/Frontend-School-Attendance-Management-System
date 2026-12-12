"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckSquare,
  Copy,
  Download,
  History,
  QrCode,
  Users,
} from "lucide-react";
import { apiFetch, downloadReport } from "@/lib/api";
import {
  AssignedClassOption,
  AttendanceRecord,
  AttendanceStatus,
  LeaveRequest,
  QRSession,
  RosterResponse,
  StudentSummary,
  User,
} from "@/lib/types";
import { AppShell, NavItem } from "./AppShell";
import { StatusBadge } from "./StatusBadge";

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; activeCls: string }[] = [
  { value: "present", label: "Present", activeCls: "bg-emerald-600 text-white border-emerald-600" },
  { value: "absent", label: "Absent", activeCls: "bg-rose-600 text-white border-rose-600" },
  { value: "late", label: "Late", activeCls: "bg-amber-500 text-white border-amber-500" },
  { value: "half_day", label: "Half-Day", activeCls: "bg-sky-600 text-white border-sky-600" },
];

export function TeacherDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState("mark");
  const [assignedClasses, setAssignedClasses] = useState<AssignedClassOption[]>([]);
  const [selectedPair, setSelectedPair] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [roster, setRoster] = useState<RosterResponse | null>(null);
  const [marks, setMarks] = useState<Record<number, { status: AttendanceStatus; remarks: string }>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>("present");
  const [editReason, setEditReason] = useState("");

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [studentSummary, setStudentSummary] = useState<StudentSummary | null>(null);
  const [qrSession, setQrSession] = useState<QRSession | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setError(null);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadAssigned = useCallback(async () => {
    try {
      const data = await apiFetch<AssignedClassOption[]>("/attendance/assigned-classes");
      setAssignedClasses(data);
      if (data.length > 0 && !selectedPair) {
        setSelectedPair(`${data[0].class_id}:${data[0].section_id}`);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }, [selectedPair]);

  const loadRoster = useCallback(async () => {
    if (!selectedPair) return;
    const [cid, sid] = selectedPair.split(":");
    try {
      const data = await apiFetch<RosterResponse>(
        `/attendance/roster?class_id=${cid}&section_id=${sid}&attendance_date=${selectedDate}`
      );
      setRoster(data);
      const initial: Record<number, { status: AttendanceStatus; remarks: string }> = {};
      data.students.forEach((s) => {
        initial[s.student_id] = {
          status: s.status || "present",
          remarks: s.remarks || "",
        };
      });
      setMarks(initial);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [selectedPair, selectedDate]);

  const loadRecordsAndLeaves = useCallback(async () => {
    try {
      const [recs, lvs] = await Promise.all([
        apiFetch<AttendanceRecord[]>("/attendance/records"),
        apiFetch<LeaveRequest[]>("/leaves"),
      ]);
      setRecords(recs);
      setLeaves(lvs);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    loadAssigned();
  }, [loadAssigned]);

  useEffect(() => {
    if (selectedPair) {
      loadRoster();
    }
  }, [selectedPair, selectedDate, loadRoster]);

  useEffect(() => {
    if (activeTab === "history" || activeTab === "leaves") {
      loadRecordsAndLeaves();
    }
  }, [activeTab, loadRecordsAndLeaves]);

  const handleSubmitAttendance = async () => {
    if (!roster) return;
    try {
      await apiFetch("/attendance/mark", {
        method: "POST",
        body: JSON.stringify({
          class_id: roster.class_id,
          section_id: roster.section_id,
          date: selectedDate,
          records: roster.students.map((s) => ({
            student_id: s.student_id,
            status: marks[s.student_id]?.status || "present",
            remarks: marks[s.student_id]?.remarks || null,
          })),
        }),
      });
      flash("Attendance submitted! Absence alerts sent to parents.");
      loadRoster();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdateSingle = async (attendanceId: number) => {
    if (!editReason.trim()) {
      setError("Please provide a reason for updating submitted attendance.");
      return;
    }
    try {
      await apiFetch(`/attendance/${attendanceId}`, {
        method: "PUT",
        body: JSON.stringify({
          status: editStatus,
          reason: editReason,
        }),
      });
      setEditingId(null);
      setEditReason("");
      flash("Attendance updated & logged in audit trail");
      loadRoster();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleGenerateQR = async () => {
    if (!selectedPair) return;
    const [cid, sid] = selectedPair.split(":");
    try {
      const data = await apiFetch<QRSession>("/attendance/qr/generate", {
        method: "POST",
        body: JSON.stringify({
          class_id: Number(cid),
          section_id: Number(sid),
          date: selectedDate,
          valid_minutes: 15,
        }),
      });
      setQrSession(data);
      flash("Classroom QR code generated (valid for 15 minutes)");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleInspectStudent = async (studentId: number) => {
    try {
      const data = await apiFetch<StudentSummary>(
        `/attendance/student/${studentId}/summary`
      );
      setStudentSummary(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReviewLeave = async (id: number, status: "approved" | "rejected") => {
    try {
      await apiFetch(`/leaves/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, review_note: `Reviewed by ${user.full_name}` }),
      });
      flash(`Leave request ${status}`);
      loadRecordsAndLeaves();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const navItems: NavItem[] = [
    { id: "mark", label: "Mark Attendance", icon: <CheckSquare className="w-4 h-4" /> },
    { id: "qr", label: "QR Attendance", icon: <QrCode className="w-4 h-4" /> },
    { id: "history", label: "Class Reports", icon: <History className="w-4 h-4" /> },
    {
      id: "leaves",
      label: "Leave Approvals",
      icon: <Calendar className="w-4 h-4" />,
      badge: leaves.filter((l) => l.status === "pending").length,
    },
  ];

  const [selClassId, selSectionId] = selectedPair ? selectedPair.split(":") : ["", ""];

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      unreadNotifications={0}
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

      {activeTab === "mark" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Mark Daily Attendance
              </h1>
              <p className="text-sm text-slate-500">
                Select an assigned class &amp; section and date to mark student attendance
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                value={selectedPair}
                onChange={(e) => setSelectedPair(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {assignedClasses.map((c) => (
                  <option
                    key={`${c.class_id}:${c.section_id}`}
                    value={`${c.class_id}:${c.section_id}`}
                  >
                    {c.class_name} - Section {c.section_name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>

          {roster && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <Users className="w-4 h-4 text-brand-600" />
                  <span>
                    <strong>
                      {roster.class_name} - Section {roster.section_name}
                    </strong>{" "}
                    ({roster.students.length} students)
                  </span>
                  {roster.already_submitted && (
                    <span className="ml-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      Submitted — Edit with reason per row
                    </span>
                  )}
                </div>

                {!roster.already_submitted && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const updated = { ...marks };
                        roster.students.forEach((s) => {
                          updated[s.student_id] = {
                            ...(updated[s.student_id] || { remarks: "" }),
                            status: "present",
                          };
                        });
                        setMarks(updated);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                    >
                      Mark All Present
                    </button>
                    <button
                      onClick={handleSubmitAttendance}
                      className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
                    >
                      Submit Attendance
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                      <th className="px-4 py-2.5">Roll No.</th>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Attendance</th>
                      <th className="px-4 py-2.5">Remarks / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.students.map((st) => {
                      const current = marks[st.student_id]?.status || "present";
                      const isRowSubmitted = Boolean(st.attendance_id);
                      return (
                        <tr key={st.student_id}>
                          <td className="px-4 py-3 font-mono text-xs">{st.roll_no}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleInspectStudent(st.student_id)}
                              className="font-medium text-slate-900 hover:text-brand-600 text-left"
                            >
                              {st.full_name}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            {isRowSubmitted ? (
                              <div className="flex items-center gap-2">
                                <StatusBadge status={st.status || "present"} />
                                {st.source === "qr" && (
                                  <span className="text-[11px] text-indigo-600 font-semibold">
                                    QR
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {STATUS_OPTIONS.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      setMarks({
                                        ...marks,
                                        [st.student_id]: {
                                          status: opt.value,
                                          remarks: marks[st.student_id]?.remarks || "",
                                        },
                                      })
                                    }
                                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                      current === opt.value
                                        ? opt.activeCls
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {isRowSubmitted && st.attendance_id ? (
                              editingId === st.attendance_id ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={editStatus}
                                    onChange={(e) =>
                                      setEditStatus(e.target.value as AttendanceStatus)
                                    }
                                    className="px-2 py-1 border border-slate-300 rounded text-xs"
                                  >
                                    <option value="present">Present</option>
                                    <option value="absent">Absent</option>
                                    <option value="late">Late</option>
                                    <option value="half_day">Half-Day</option>
                                  </select>
                                  <input
                                    placeholder="Reason required..."
                                    value={editReason}
                                    onChange={(e) => setEditReason(e.target.value)}
                                    className="px-2 py-1 border border-slate-300 rounded text-xs"
                                  />
                                  <button
                                    onClick={() => handleUpdateSingle(st.attendance_id!)}
                                    className="px-2.5 py-1 rounded bg-amber-600 text-white text-xs font-medium"
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={() => setEditingId(null)}
                                    className="text-xs text-slate-500"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setEditingId(st.attendance_id!);
                                    setEditStatus(st.status || "present");
                                    setEditReason("");
                                  }}
                                  className="text-xs text-brand-600 font-semibold hover:underline"
                                >
                                  Edit with Permission
                                </button>
                              )
                            ) : (
                              <input
                                placeholder="Optional note..."
                                value={marks[st.student_id]?.remarks || ""}
                                onChange={(e) =>
                                  setMarks({
                                    ...marks,
                                    [st.student_id]: {
                                      status: current,
                                      remarks: e.target.value,
                                    },
                                  })
                                }
                                className="w-full max-w-[200px] px-2.5 py-1 border border-slate-200 rounded text-xs"
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {studentSummary && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-semibold text-slate-900">
                  Student History: {studentSummary.student_name} (Roll{" "}
                  {studentSummary.roll_no})
                </h2>
                <button
                  onClick={() => setStudentSummary(null)}
                  className="text-xs text-slate-500 underline"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="p-3 rounded-lg bg-slate-50">
                  <div className="text-xs text-slate-500">Rate</div>
                  <div className="text-lg font-bold text-brand-600">
                    {studentSummary.attendance_percentage}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-emerald-50">
                  <div className="text-xs text-emerald-700">Present</div>
                  <div className="text-lg font-bold text-emerald-700">
                    {studentSummary.present_days}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-rose-50">
                  <div className="text-xs text-rose-700">Absent</div>
                  <div className="text-lg font-bold text-rose-700">
                    {studentSummary.absent_days}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-amber-50">
                  <div className="text-xs text-amber-700">Late</div>
                  <div className="text-lg font-bold text-amber-700">
                    {studentSummary.late_days}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-sky-50">
                  <div className="text-xs text-sky-700">Half-Day</div>
                  <div className="text-lg font-bold text-sky-700">
                    {studentSummary.half_days}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "qr" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Classroom QR Code Attendance
          </h1>
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4 max-w-xl">
            <p className="text-sm text-slate-600">
              Generate a time-limited QR code for students in your selected class to
              scan and check in with server-side validation.
            </p>
            <div className="flex flex-wrap gap-3">
              <select
                value={selectedPair}
                onChange={(e) => setSelectedPair(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {assignedClasses.map((c) => (
                  <option
                    key={`${c.class_id}:${c.section_id}`}
                    value={`${c.class_id}:${c.section_id}`}
                  >
                    {c.class_name} - Section {c.section_name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleGenerateQR}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
              >
                <QrCode className="w-4 h-4" /> Generate 15-Min QR
              </button>
            </div>

            {qrSession && (
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-6">
                <img
                  src={qrSession.qr_svg_data_uri}
                  alt="Classroom Attendance QR Code"
                  className="w-44 h-44 border border-slate-200 rounded-xl p-2 bg-white"
                />
                <div className="space-y-2 text-sm">
                  <div className="font-semibold text-slate-900">
                    {qrSession.class_name} - Section {qrSession.section_name}
                  </div>
                  <div className="text-xs text-slate-500">
                    Date: {qrSession.date} &bull; Expires:{" "}
                    {new Date(qrSession.expires_at).toLocaleTimeString()}
                  </div>
                  <div className="p-2 bg-slate-100 rounded font-mono text-xs break-all">
                    {qrSession.token}
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(qrSession.token);
                      flash("QR token copied to clipboard");
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-brand-600 font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Token for Student Check-in
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "history" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              Class Attendance Reports
            </h1>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  downloadReport("excel", {
                    class_id: selClassId,
                    section_id: selSectionId,
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Class Excel
              </button>
              <button
                onClick={() =>
                  downloadReport("pdf", {
                    class_id: selClassId,
                    section_id: selSectionId,
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Class PDF
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Roll No</th>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Class</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5">{r.date}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{r.roll_no}</td>
                    <td className="px-4 py-2.5 font-medium">{r.student_name}</td>
                    <td className="px-4 py-2.5">
                      {r.class_name}-{r.section_name}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-2.5 uppercase text-xs text-slate-500">{r.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "leaves" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">
            Student Leave Requests
          </h1>
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-medium">
                      {l.student_name} ({l.class_name}-{l.section_name})
                    </td>
                    <td className="px-4 py-2.5">
                      {l.start_date} to {l.end_date}
                    </td>
                    <td className="px-4 py-2.5">{l.reason}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      {l.status === "pending" ? (
                        <>
                          <button
                            onClick={() => handleReviewLeave(l.id, "approved")}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-medium"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReviewLeave(l.id, "rejected")}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-medium"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Reviewed</span>
                      )}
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

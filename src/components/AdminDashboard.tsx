"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { apiFetch, downloadReport } from "@/lib/api";
import {
  AcademicSession,
  AdminDashboardData,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogItem,
  LeaveRequest,
  ParentItem,
  SchoolClass,
  Section,
  Student,
  Subject,
  Teacher,
  User,
} from "@/lib/types";
import { AppShell, NavItem } from "./AppShell";
import { StatusBadge } from "./StatusBadge";

export function AdminDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [parents, setParents] = useState<ParentItem[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [studentSearch, setStudentSearch] = useState("");
  const [studentClassFilter, setStudentClassFilter] = useState("");
  const [recordStart, setRecordStart] = useState("");
  const [recordEnd, setRecordEnd] = useState("");
  const [recordClass, setRecordClass] = useState("");
  const [recordStatus, setRecordStatus] = useState("");

  // Forms
  const [newStudent, setNewStudent] = useState({
    full_name: "",
    email: "",
    roll_no: "",
    admission_no: "",
    class_id: "",
    section_id: "",
    parent_id: "",
  });
  const [newTeacher, setNewTeacher] = useState({
    full_name: "",
    email: "",
    employee_id: "",
    department: "",
    phone: "",
  });
  const [newAssign, setNewAssign] = useState({
    teacher_id: "",
    class_id: "",
    section_id: "",
    subject_id: "",
    is_class_teacher: true,
  });
  const [newSession, setNewSession] = useState({
    name: "",
    start_date: "",
    end_date: "",
    is_active: true,
  });
  const [newClass, setNewClass] = useState({
    name: "",
    grade_level: 11,
    session_id: "",
  });
  const [newSection, setNewSection] = useState({
    name: "",
    class_id: "",
    capacity: 40,
  });
  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    class_id: "",
  });

  // Inline attendance edit
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>("present");
  const [editReason, setEditReason] = useState("");

  const flash = (msg: string) => {
    setNotice(msg);
    setError(null);
    setTimeout(() => setNotice(null), 4000);
  };

  const loadCore = useCallback(async () => {
    try {
      const [dash, cls, sec, sub, sess, stu, tea, par, lv] = await Promise.all([
        apiFetch<AdminDashboardData>("/admin/dashboard"),
        apiFetch<SchoolClass[]>("/admin/classes"),
        apiFetch<Section[]>("/admin/sections"),
        apiFetch<Subject[]>("/admin/subjects"),
        apiFetch<AcademicSession[]>("/admin/sessions"),
        apiFetch<Student[]>("/admin/students"),
        apiFetch<Teacher[]>("/admin/teachers"),
        apiFetch<ParentItem[]>("/admin/parents"),
        apiFetch<LeaveRequest[]>("/leaves"),
      ]);
      setDashboard(dash);
      setClasses(cls);
      setSections(sec);
      setSubjects(sub);
      setSessions(sess);
      setStudents(stu);
      setTeachers(tea);
      setParents(par);
      setLeaves(lv);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (recordStart) params.set("start_date", recordStart);
      if (recordEnd) params.set("end_date", recordEnd);
      if (recordClass) params.set("class_id", recordClass);
      if (recordStatus) params.set("status", recordStatus);
      const qs = params.toString();
      const data = await apiFetch<AttendanceRecord[]>(
        `/attendance/records${qs ? `?${qs}` : ""}`
      );
      setRecords(data);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [recordStart, recordEnd, recordClass, recordStatus]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const logs = await apiFetch<AuditLogItem[]>("/admin/audit-logs?limit=150");
      setAuditLogs(logs);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    if (activeTab === "attendance") loadRecords();
    if (activeTab === "audit") loadAuditLogs();
  }, [activeTab, loadRecords, loadAuditLogs]);

  const navItems: NavItem[] = [
    { id: "overview", label: "Dashboard", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "students", label: "Students", icon: <Users className="w-4 h-4" /> },
    { id: "teachers", label: "Teachers", icon: <UserCheck className="w-4 h-4" /> },
    { id: "academics", label: "Classes & Sessions", icon: <BookOpen className="w-4 h-4" /> },
    { id: "attendance", label: "Reports & Records", icon: <ClipboardList className="w-4 h-4" /> },
    {
      id: "leaves",
      label: "Leave Requests",
      icon: <Calendar className="w-4 h-4" />,
      badge: dashboard?.pending_leaves || 0,
    },
    { id: "audit", label: "Audit Logs", icon: <History className="w-4 h-4" /> },
  ];

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/students", {
        method: "POST",
        body: JSON.stringify({
          ...newStudent,
          class_id: Number(newStudent.class_id),
          section_id: Number(newStudent.section_id),
          parent_id: newStudent.parent_id ? Number(newStudent.parent_id) : null,
        }),
      });
      setNewStudent({
        full_name: "",
        email: "",
        roll_no: "",
        admission_no: "",
        class_id: "",
        section_id: "",
        parent_id: "",
      });
      flash("Student added successfully");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDeleteStudent = async (id: number) => {
    try {
      await apiFetch(`/admin/students/${id}`, { method: "DELETE" });
      flash("Student removed");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/teachers", {
        method: "POST",
        body: JSON.stringify(newTeacher),
      });
      setNewTeacher({
        full_name: "",
        email: "",
        employee_id: "",
        department: "",
        phone: "",
      });
      flash("Teacher created successfully");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/teacher-assignments", {
        method: "POST",
        body: JSON.stringify({
          teacher_id: Number(newAssign.teacher_id),
          class_id: Number(newAssign.class_id),
          section_id: Number(newAssign.section_id),
          subject_id: newAssign.subject_id ? Number(newAssign.subject_id) : null,
          is_class_teacher: newAssign.is_class_teacher,
        }),
      });
      flash("Teacher assigned to class/section");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/sessions", {
        method: "POST",
        body: JSON.stringify(newSession),
      });
      setNewSession({ name: "", start_date: "", end_date: "", is_active: false });
      flash("Academic session created");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/classes", {
        method: "POST",
        body: JSON.stringify({
          name: newClass.name,
          grade_level: Number(newClass.grade_level),
          session_id: Number(newClass.session_id),
        }),
      });
      setNewClass({ name: "", grade_level: 11, session_id: "" });
      flash("Class created");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/sections", {
        method: "POST",
        body: JSON.stringify({
          name: newSection.name,
          class_id: Number(newSection.class_id),
          capacity: Number(newSection.capacity),
        }),
      });
      setNewSection({ name: "", class_id: "", capacity: 40 });
      flash("Section created");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/subjects", {
        method: "POST",
        body: JSON.stringify({
          name: newSubject.name,
          code: newSubject.code,
          class_id: Number(newSubject.class_id),
        }),
      });
      setNewSubject({ name: "", code: "", class_id: "" });
      flash("Subject created");
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpdateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    try {
      await apiFetch(`/attendance/${editingRecord.id}`, {
        method: "PUT",
        body: JSON.stringify({
          status: editStatus,
          reason: editReason,
        }),
      });
      setEditingRecord(null);
      setEditReason("");
      flash("Attendance updated and recorded in audit log");
      loadRecords();
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleLeaveReview = async (id: number, status: "approved" | "rejected") => {
    try {
      await apiFetch(`/leaves/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          review_note: `Reviewed by Admin (${status})`,
        }),
      });
      flash(`Leave request ${status}`);
      loadCore();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filteredStudents = students.filter((s) => {
    if (studentClassFilter && String(s.class_id) !== studentClassFilter) return false;
    if (!studentSearch.trim()) return true;
    const term = studentSearch.toLowerCase();
    return (
      s.full_name.toLowerCase().includes(term) ||
      s.roll_no.toLowerCase().includes(term) ||
      s.admission_no.toLowerCase().includes(term)
    );
  });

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
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex justify-between items-center">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}
      {notice && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {notice}
        </div>
      )}

      {activeTab === "overview" && dashboard && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                School Admin Dashboard
              </h1>
              <p className="text-sm text-slate-500">
                Real-time attendance overview, class comparisons, and alerts
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => downloadReport("excel")}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export Excel
              </button>
              <button
                onClick={() => downloadReport("pdf")}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
              >
                <FileText className="w-4 h-4" /> Export PDF
              </button>
            </div>
          </div>

          {/* 4 KPI cards matching the spec */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
                <span>Total Students</span>
                <Users className="w-5 h-5 text-brand-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {dashboard.total_students}
              </div>
              <div className="mt-1 text-xs text-slate-500">Across all classes</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
                <span>Present Today</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-emerald-700">
                {dashboard.present_today + dashboard.late_today}
              </div>
              <div className="mt-1 text-xs text-emerald-600 font-medium">
                {dashboard.attendance_rate_today}% today&apos;s rate
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
                <span>Absent Today</span>
                <UserX className="w-5 h-5 text-rose-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-rose-600">
                {dashboard.absent_today}
              </div>
              <div className="mt-1 text-xs text-slate-500">Students absent today</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-sm font-medium">
                <span>Total Teachers</span>
                <UserCheck className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {dashboard.total_teachers}
              </div>
              <div className="mt-1 text-xs text-slate-500">Active faculty members</div>
            </div>
          </div>

          {/* Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 14-day attendance trend bar chart */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-1">
                Attendance Trend (Recent School Days)
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Daily school-wide attendance percentage
              </p>
              {dashboard.trends.length === 0 ? (
                <div className="text-sm text-slate-400 py-12 text-center">
                  No trend data recorded yet
                </div>
              ) : (
                <div className="flex items-end gap-2 h-48 pt-4">
                  {dashboard.trends.map((t) => (
                    <div
                      key={t.date}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      <span className="text-[10px] font-semibold text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        {t.percentage}%
                      </span>
                      <div className="w-full max-w-[36px] bg-slate-100 rounded-t-md h-36 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-brand-600 hover:bg-brand-700 rounded-t-md transition-all"
                          style={{ height: `${Math.max(t.percentage, 4)}%` }}
                          title={`${t.date}: ${t.percentage}% (P:${t.present}, A:${t.absent}, L:${t.late})`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 truncate max-w-full">
                        {t.date.slice(5)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Class Comparisons */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900 mb-1">
                Class Comparisons
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Cumulative attendance rate by section
              </p>
              <div className="space-y-4">
                {dashboard.class_comparisons.map((c) => (
                  <div key={c.section_id}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-slate-800">
                        {c.class_name} - {c.section_name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {c.attendance_percentage}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          c.attendance_percentage >= 85
                            ? "bg-emerald-500"
                            : c.attendance_percentage >= 75
                            ? "bg-amber-500"
                            : "bg-rose-500"
                        }`}
                        style={{ width: `${c.attendance_percentage}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {c.total_students} students &bull; Today: {c.present_today} present,{" "}
                      {c.absent_today} absent
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Low Attendance Students Alert */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h2 className="font-semibold text-slate-900">
                Low Attendance Students (Below 75% Threshold)
              </h2>
            </div>
            {dashboard.low_attendance_students.length === 0 ? (
              <p className="text-sm text-slate-500">
                All students currently meet the 75% attendance requirement.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                      <th className="px-4 py-2.5">Roll No</th>
                      <th className="px-4 py-2.5">Student</th>
                      <th className="px-4 py-2.5">Class</th>
                      <th className="px-4 py-2.5">Absences</th>
                      <th className="px-4 py-2.5">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboard.low_attendance_students.map((st) => (
                      <tr key={st.student_id}>
                        <td className="px-4 py-2.5 font-mono text-xs">{st.roll_no}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {st.student_name}
                        </td>
                        <td className="px-4 py-2.5">
                          {st.class_name} - {st.section_name}
                        </td>
                        <td className="px-4 py-2.5 text-rose-600 font-medium">
                          {st.absent_days} / {st.total_days} days
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            {st.attendance_percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "students" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">Student Management</h1>

          {/* Add Student Form */}
          <form
            onSubmit={handleCreateStudent}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <input
              required
              placeholder="Full Name"
              value={newStudent.full_name}
              onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="email"
              placeholder="Student Email"
              value={newStudent.email}
              onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              placeholder="Roll No (e.g. 106)"
              value={newStudent.roll_no}
              onChange={(e) => setNewStudent({ ...newStudent, roll_no: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              placeholder="Admission No (e.g. ADM-2026-011)"
              value={newStudent.admission_no}
              onChange={(e) => setNewStudent({ ...newStudent, admission_no: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <select
              required
              value={newStudent.class_id}
              onChange={(e) =>
                setNewStudent({ ...newStudent, class_id: e.target.value, section_id: "" })
              }
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              required
              value={newStudent.section_id}
              onChange={(e) => setNewStudent({ ...newStudent, section_id: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select Section</option>
              {sections
                .filter((s) => !newStudent.class_id || String(s.class_id) === newStudent.class_id)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))}
            </select>
            <select
              value={newStudent.parent_id}
              onChange={(e) => setNewStudent({ ...newStudent, parent_id: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Link Parent (Optional)</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Add Student
            </button>
          </form>

          {/* Search & Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  placeholder="Search by name, roll no, or admission no..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <select
                value={studentClassFilter}
                onChange={(e) => setStudentClassFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                  <tr>
                    <th className="px-4 py-2.5">Roll No</th>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Admission</th>
                    <th className="px-4 py-2.5">Class</th>
                    <th className="px-4 py-2.5">Parent</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((st) => (
                    <tr key={st.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{st.roll_no}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900">{st.full_name}</div>
                        <div className="text-xs text-slate-500">{st.email}</div>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{st.admission_no}</td>
                      <td className="px-4 py-2.5">
                        {st.class_name} - {st.section_name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {st.parent_name || "Unassigned"}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => handleDeleteStudent(st.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "teachers" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Teacher Management & Class Assignments
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateTeacher}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h2 className="font-semibold text-slate-900">Add Teacher</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Full Name"
                  value={newTeacher.full_name}
                  onChange={(e) => setNewTeacher({ ...newTeacher, full_name: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={newTeacher.email}
                  onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  required
                  placeholder="Employee ID (e.g. EMP-104)"
                  value={newTeacher.employee_id}
                  onChange={(e) => setNewTeacher({ ...newTeacher, employee_id: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  placeholder="Department"
                  value={newTeacher.department}
                  onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" /> Create Teacher
              </button>
            </form>

            <form
              onSubmit={handleAssignTeacher}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h2 className="font-semibold text-slate-900">Assign Teacher to Class</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  required
                  value={newAssign.teacher_id}
                  onChange={(e) => setNewAssign({ ...newAssign, teacher_id: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Select Teacher</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={newAssign.class_id}
                  onChange={(e) =>
                    setNewAssign({
                      ...newAssign,
                      class_id: e.target.value,
                      section_id: "",
                      subject_id: "",
                    })
                  }
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={newAssign.section_id}
                  onChange={(e) => setNewAssign({ ...newAssign, section_id: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Select Section</option>
                  {sections
                    .filter((s) => !newAssign.class_id || String(s.class_id) === newAssign.class_id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        Section {s.name}
                      </option>
                    ))}
                </select>
                <select
                  value={newAssign.subject_id}
                  onChange={(e) => setNewAssign({ ...newAssign, subject_id: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Subject (Optional)</option>
                  {subjects
                    .filter((sb) => !newAssign.class_id || String(sb.class_id) === newAssign.class_id)
                    .map((sb) => (
                      <option key={sb.id} value={sb.id}>
                        {sb.name}
                      </option>
                    ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
              >
                Assign Teacher
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Employee ID</th>
                  <th className="px-4 py-2.5">Teacher</th>
                  <th className="px-4 py-2.5">Department</th>
                  <th className="px-4 py-2.5">Assigned Classes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{t.employee_id}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{t.full_name}</div>
                      <div className="text-xs text-slate-500">{t.email}</div>
                    </td>
                    <td className="px-4 py-2.5">{t.department || "-"}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {t.assignments.length === 0 ? (
                          <span className="text-xs text-slate-400">No assignments</span>
                        ) : (
                          t.assignments.map((a) => (
                            <span
                              key={a.id}
                              className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-xs font-medium border border-brand-100"
                            >
                              {a.class_name}-{a.section_name}
                              {a.subject_name ? ` (${a.subject_name})` : ""}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "academics" && (
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Academic Sessions, Classes, Sections & Subjects
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateSession}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h2 className="font-semibold text-slate-900">Academic Sessions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Name (e.g. 2027-2028)"
                  value={newSession.name}
                  onChange={(e) => setNewSession({ ...newSession, name: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  required
                  type="date"
                  value={newSession.start_date}
                  onChange={(e) => setNewSession({ ...newSession, start_date: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  required
                  type="date"
                  value={newSession.end_date}
                  onChange={(e) => setNewSession({ ...newSession, end_date: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
              >
                Add Session
              </button>
              <div className="pt-2 space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <span>
                      <strong>{s.name}</strong> ({s.start_date} to {s.end_date})
                    </span>
                    {s.is_active ? (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700 font-semibold">
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/admin/sessions/${s.id}/activate`, {
                            method: "PATCH",
                          });
                          loadCore();
                        }}
                        className="text-xs text-brand-600 font-semibold hover:underline"
                      >
                        Set Active
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </form>

            <div className="space-y-4">
              <form
                onSubmit={handleCreateClass}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <h2 className="font-semibold text-slate-900">Create Class</h2>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="Class Name (e.g. Grade 11)"
                    value={newClass.name}
                    onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    required
                    type="number"
                    min={1}
                    max={12}
                    value={newClass.grade_level}
                    onChange={(e) =>
                      setNewClass({ ...newClass, grade_level: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <select
                    required
                    value={newClass.session_id}
                    onChange={(e) => setNewClass({ ...newClass, session_id: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Session</option>
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
                >
                  Add Class
                </button>
              </form>

              <form
                onSubmit={handleCreateSection}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <h2 className="font-semibold text-slate-900">Create Section</h2>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    required
                    value={newSection.class_id}
                    onChange={(e) => setNewSection({ ...newSection, class_id: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Section (e.g. C)"
                    value={newSection.name}
                    onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    value={newSection.capacity}
                    onChange={(e) =>
                      setNewSection({ ...newSection, capacity: Number(e.target.value) })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
                >
                  Add Section
                </button>
              </form>

              <form
                onSubmit={handleCreateSubject}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <h2 className="font-semibold text-slate-900">Create Subject</h2>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    required
                    value={newSubject.class_id}
                    onChange={(e) => setNewSubject({ ...newSubject, class_id: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Subject Name"
                    value={newSubject.name}
                    onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    required
                    placeholder="Code (e.g. PHY-10)"
                    value={newSubject.code}
                    onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
                >
                  Add Subject
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "attendance" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-slate-900">
              Attendance Records & Reports
            </h1>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  downloadReport("excel", {
                    start_date: recordStart,
                    end_date: recordEnd,
                    class_id: recordClass,
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> Excel (.xlsx)
              </button>
              <button
                onClick={() =>
                  downloadReport("pdf", {
                    start_date: recordStart,
                    end_date: recordEnd,
                    class_id: recordClass,
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium"
              >
                <Download className="w-4 h-4" /> PDF Report
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap gap-3 items-end">
            <div>
              <label className="block text-xs text-slate-500 mb-1">From Date</label>
              <input
                type="date"
                value={recordStart}
                onChange={(e) => setRecordStart(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">To Date</label>
              <input
                type="date"
                value={recordEnd}
                onChange={(e) => setRecordEnd(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Class</label>
              <select
                value={recordClass}
                onChange={(e) => setRecordClass(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Status</label>
              <select
                value={recordStatus}
                onChange={(e) => setRecordStatus(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">All Statuses</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
            </div>
            <button
              onClick={loadRecords}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium"
            >
              Apply Filters
            </button>
          </div>

          {editingRecord && (
            <form
              onSubmit={handleUpdateRecord}
              className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-end gap-3"
            >
              <div className="text-sm font-medium text-amber-900 w-full">
                Editing {editingRecord.student_name} ({editingRecord.date})
              </div>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as AttendanceStatus)}
                className="px-3 py-2 border border-amber-300 rounded-lg text-sm bg-white"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
              <input
                required
                placeholder="Reason for change (saved to audit log)"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className="flex-1 min-w-[220px] px-3 py-2 border border-amber-300 rounded-lg text-sm bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium"
              >
                Save Update
              </button>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm"
              >
                Cancel
              </button>
            </form>
          )}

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
                  <th className="px-4 py-2.5">Marked By</th>
                  <th className="px-4 py-2.5 text-right">Edit</th>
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
                    <td className="px-4 py-2.5 text-slate-600">{r.marked_by_name}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        onClick={() => {
                          setEditingRecord(r);
                          setEditStatus(r.status);
                          setEditReason("");
                        }}
                        className="text-xs text-brand-600 font-semibold hover:underline"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "leaves" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Leave Requests</h1>
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Class</th>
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
                      {l.student_name} (#{l.roll_no})
                    </td>
                    <td className="px-4 py-2.5">
                      {l.class_name}-{l.section_name}
                    </td>
                    <td className="px-4 py-2.5">
                      {l.start_date} to {l.end_date}
                    </td>
                    <td className="px-4 py-2.5 max-w-xs">{l.reason}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      {l.status === "pending" ? (
                        <>
                          <button
                            onClick={() => handleLeaveReview(l.id, "approved")}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-medium"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleLeaveReview(l.id, "rejected")}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-medium"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {l.reviewed_by_name || "Reviewed"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "audit" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">
            Attendance Audit Logs
          </h1>
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Change</th>
                  <th className="px-4 py-2.5">Changed By</th>
                  <th className="px-4 py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
                      {log.student_name} (#{log.roll_no})
                    </td>
                    <td className="px-4 py-2.5 uppercase text-xs font-semibold">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5">
                      {log.old_status ? `${log.old_status} -> ` : ""}
                      <span className="font-semibold">{log.new_status}</span>
                    </td>
                    <td className="px-4 py-2.5">{log.changed_by_name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{log.reason || "-"}</td>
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

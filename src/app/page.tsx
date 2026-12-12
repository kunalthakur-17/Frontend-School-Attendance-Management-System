"use client";

import React, { useEffect, useState } from "react";
import { GraduationCap, Lock, Mail, ShieldCheck } from "lucide-react";
import { apiFetch, getToken, setToken } from "@/lib/api";
import { User } from "@/lib/types";
import { AdminDashboard } from "@/components/AdminDashboard";
import { TeacherDashboard } from "@/components/TeacherDashboard";
import { StudentDashboard } from "@/components/StudentDashboard";
import { ParentDashboard } from "@/components/ParentDashboard";

const DEMO_ACCOUNTS = [
  {
    role: "Admin",
    email: "admin@school.edu",
    desc: "Manage teachers, students, classes, reports & audit logs",
    color: "border-indigo-200 hover:border-indigo-400 bg-indigo-50/50",
  },
  {
    role: "Teacher",
    email: "teacher@school.edu",
    desc: "Mark daily attendance, generate QR codes & approve leaves",
    color: "border-emerald-200 hover:border-emerald-400 bg-emerald-50/50",
  },
  {
    role: "Student",
    email: "student@school.edu",
    desc: "View monthly attendance %, QR check-in & apply for leave",
    color: "border-sky-200 hover:border-sky-400 bg-sky-50/50",
  },
  {
    role: "Parent",
    email: "parent@school.edu",
    desc: "Track child attendance, receive absence alerts & reports",
    color: "border-amber-200 hover:border-amber-400 bg-amber-50/50",
  },
];

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("admin@school.edu");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch<User>("/auth/me")
      .then((me) => setUser(me))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const data = await apiFetch<{ access_token: string; user: User }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email: loginEmail, password: loginPassword }),
        }
      );
      setToken(data.access_token);
      setUser(data.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Loading EduTrack Attendance System...
      </div>
    );
  }

  if (user) {
    if (user.role === "admin") return <AdminDashboard user={user} onLogout={handleLogout} />;
    if (user.role === "teacher") return <TeacherDashboard user={user} onLogout={handleLogout} />;
    if (user.role === "student") return <StudentDashboard user={user} onLogout={handleLogout} />;
    return <ParentDashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Left column: Login form */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">EduTrack</h1>
              <p className="text-xs text-slate-500">
                School Attendance Management System
              </p>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-slate-900 mb-1">
            Sign in to your portal
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Role-based access for Admin, Teachers, Students, and Parents
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              performLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>JWT authentication &amp; immutable audit logging</span>
          </div>
        </div>

        {/* Right column: Quick Demo Roles */}
        <div className="bg-slate-50 p-8 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-center">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
            Quick Demo Portals
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Click any role below to sign in instantly (Password:{" "}
            <code className="px-1 py-0.5 bg-slate-200 rounded text-slate-800">
              Password123!
            </code>
            )
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Password123!");
                  performLogin(acc.email, "Password123!");
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${acc.color}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-900">
                    {acc.role} Portal
                  </span>
                  <span className="text-xs font-mono text-slate-600">
                    {acc.email}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{acc.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import {
  Bell,
  GraduationCap,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { User } from "@/lib/types";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface AppShellProps {
  user: User;
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  unreadNotifications: number;
  onOpenNotifications?: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, { title: string; badge: string }> = {
  admin: { title: "Administration Portal", badge: "bg-indigo-100 text-indigo-800" },
  teacher: { title: "Faculty Portal", badge: "bg-emerald-100 text-emerald-800" },
  student: { title: "Student Portal", badge: "bg-sky-100 text-sky-800" },
  parent: { title: "Parent Portal", badge: "bg-amber-100 text-amber-800" },
};

export function AppShell({
  user,
  navItems,
  activeTab,
  onTabChange,
  unreadNotifications,
  onOpenNotifications,
  onLogout,
  children,
}: AppShellProps) {
  const roleInfo = ROLE_LABELS[user.role] || {
    title: "Portal",
    badge: "bg-slate-100 text-slate-800",
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-100 hidden md:flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight">EduTrack</div>
            <div className="text-xs text-slate-400">{roleInfo.title}</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500 text-white font-semibold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Role-Based Access Active</span>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="md:hidden flex items-center gap-2 font-bold text-slate-900">
              <GraduationCap className="w-5 h-5 text-brand-600" />
              EduTrack
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${roleInfo.badge}`}
            >
              {user.role}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {onOpenNotifications && (
              <button
                onClick={onOpenNotifications}
                className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            )}
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-900">
                {user.full_name}
              </div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>
            <button
              onClick={onLogout}
              className="md:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Mobile navigation bar */}
        <div className="md:hidden flex overflow-x-auto gap-1 px-3 py-2 bg-white border-b border-slate-200">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                activeTab === item.id
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

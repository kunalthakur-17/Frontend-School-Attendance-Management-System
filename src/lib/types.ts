export type UserRole = "admin" | "teacher" | "student" | "parent";
export type AttendanceStatus = "present" | "absent" | "late" | "half_day";
export type LeaveStatus = "pending" | "approved" | "rejected";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  teacher_id?: number | null;
  student_id?: number | null;
  parent_id?: number | null;
}

export interface AcademicSession {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export interface SchoolClass {
  id: number;
  name: string;
  grade_level: number;
  session_id: number;
}

export interface Section {
  id: number;
  name: string;
  class_id: number;
  capacity: number;
  class_name?: string | null;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  class_id: number;
}

export interface Assignment {
  id: number;
  teacher_id: number;
  teacher_name: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  subject_id?: number | null;
  subject_name?: string | null;
  is_class_teacher: boolean;
}

export interface Teacher {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  employee_id: string;
  department?: string | null;
  phone?: string | null;
  is_active: boolean;
  assignments: Assignment[];
}

export interface Student {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  roll_no: string;
  admission_no: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  parent_id?: number | null;
  parent_name?: string | null;
  parent_email?: string | null;
  date_of_birth?: string | null;
  is_active: boolean;
}

export interface ParentItem {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
}

export interface RosterStudent {
  student_id: number;
  roll_no: string;
  full_name: string;
  admission_no: string;
  attendance_id?: number | null;
  status?: AttendanceStatus | null;
  remarks?: string | null;
  source?: string | null;
}

export interface RosterResponse {
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  date: string;
  already_submitted: boolean;
  students: RosterStudent[];
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  student_name: string;
  roll_no: string;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string | null;
  source: string;
  marked_by_name: string;
  updated_by_name?: string | null;
  updated_at: string;
}

export interface MonthlyStat {
  month: string;
  present: number;
  absent: number;
  late: number;
  half_day: number;
  total: number;
  percentage: number;
}

export interface StudentSummary {
  student_id: number;
  student_name: string;
  roll_no: string;
  class_name: string;
  section_name: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  half_days: number;
  attendance_percentage: number;
  monthly_breakdown: MonthlyStat[];
  recent_records: AttendanceRecord[];
}

export interface QRSession {
  id: number;
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
  date: string;
  token: string;
  expires_at: string;
  is_active: boolean;
  qr_svg_data_uri: string;
}

export interface LeaveRequest {
  id: number;
  student_id: number;
  student_name: string;
  roll_no: string;
  class_name: string;
  section_name: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  review_note?: string | null;
  reviewed_by_name?: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  student_id?: number | null;
  created_at: string;
}

export interface AuditLogItem {
  id: number;
  attendance_id?: number | null;
  student_id: number;
  student_name: string;
  roll_no: string;
  action: string;
  old_status?: string | null;
  new_status: string;
  changed_by_name: string;
  reason?: string | null;
  timestamp: string;
}

export interface AdminDashboardData {
  total_students: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  half_day_today: number;
  attendance_rate_today: number;
  total_teachers: number;
  pending_leaves: number;
  trends: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
    half_day: number;
    percentage: number;
  }>;
  class_comparisons: Array<{
    class_id: number;
    class_name: string;
    section_id: number;
    section_name: string;
    total_students: number;
    present_today: number;
    absent_today: number;
    attendance_percentage: number;
  }>;
  low_attendance_students: Array<{
    student_id: number;
    student_name: string;
    roll_no: string;
    class_name: string;
    section_name: string;
    attendance_percentage: number;
    absent_days: number;
    total_days: number;
  }>;
}

export interface AssignedClassOption {
  class_id: number;
  class_name: string;
  section_id: number;
  section_name: string;
}

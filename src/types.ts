export type UserRole = 'student' | 'parent' | 'teacher' | 'principal';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  studentId?: string; // For student/parent to link ward
  assignedClasses?: string[]; // For teachers (e.g. ['10-A', '10-B'])
  phone?: string;
}

export interface Student {
  id: string;
  name: string;
  rollNo: number;
  classId: string;
  parentId: string;
  parentName?: string;
  parentEmail: string;
  bloodGroup?: string;
  dob?: string;
  emergencyContact?: string;
  avatar: string;
  attendancePercentage: number;
  statusToday: 'present' | 'absent' | 'late' | 'excused';
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: string | number;
  section: string;
  classTeacherId: string;
  classTeacherName: string;
  totalStudents: number;
  roomNumber: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'excused';
  markedBy: string;
  markedAt: string;
  remarks?: string;
}

export interface AttendanceSummary {
  studentId: string;
  studentName: string;
  rollNo?: number;
  classId: string;
  percentage: number;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  monthlyBreakdown?: {
    month: string;
    present: number;
    absent: number;
    percentage: number;
  }[];
  monthBreakdown?: {
    currentMonth: { name: string; present: number; absent: number; late: number; total: number; percentage: number };
    lastMonth: { name: string; present: number; absent: number; late: number; total: number; percentage: number };
  };
  recentHistory: AttendanceRecord[];
}

export interface Period {
  periodNumber: number;
  subject: string;
  teacherName: string;
  roomNumber: string;
  startTime: string;
  endTime: string;
}

export interface DayTimetable {
  classId: string;
  day: string; // 'Monday', 'Tuesday', ...
  periods: Period[];
}

export interface EscalationRequest {
  id: string;
  requestId?: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  studentId?: string;
  studentName?: string;
  category: string;
  message: string;
  status: 'Open' | 'Under Review' | 'In Progress' | 'Resolved' | 'Closed';
  createdAt: string;
  assignedTo?: string;
  responseNotes?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  publishedBy: string;
  publishedAt: string;
  priority: 'low' | 'normal' | 'medium' | 'high' | 'urgent';
  targetRoles?: UserRole[];
}

export interface SchoolAnalytics {
  overallAttendancePercentage: number;
  totalStudentsEnrolled: number;
  totalPresentToday: number;
  totalAbsentToday: number;
  classBreakdown: {
    classId: string;
    total: number;
    present: number;
    absent: number;
    percentage: number;
  }[];
  attendanceTrend: {
    date: string;
    percentage: number;
  }[];
  lowestAttendanceClass: {
    classId: string;
    percentage: number;
    absentToday: number;
  };
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  status: 'SUCCESS' | 'FAILURE' | 'ACCESS_DENIED';
  timestamp: string;
  resourceType?: string;
  resourceId?: string;
}

export interface PendingAction {
  id: string;
  type: 'mark_attendance' | 'create_escalation' | 'broadcast_announcement';
  title?: string;
  description: string;
  payload: any;
  requiresRole: UserRole[];
  expiresAt?: number;
  createdAt?: string;
  status?: string;
}

export interface ToolExecution {
  toolName?: string;
  name?: string;
  args: Record<string, any>;
  result?: any;
  status?: 'success' | 'denied' | 'error';
  message?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolCalls?: ToolExecution[];
  pendingAction?: PendingAction;
  escalationCard?: {
    suggestedCategory: string;
    suggestedMessage: string;
  };
  isError?: boolean;
}

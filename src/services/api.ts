import {
  User,
  Student,
  SchoolClass,
  AttendanceSummary,
  DayTimetable,
  EscalationRequest,
  Announcement,
  SchoolAnalytics,
  ChatMessage,
  PendingAction,
  ActivityLog,
} from '../types';
import { dbStore } from './db';

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    fallbackFn?: () => Promise<T>
  ): Promise<T> {
    try {
      const res = await fetch(endpoint, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!res.ok) {
        if (fallbackFn) {
          return await fallbackFn();
        }
        const errorData = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(errorData.error || `HTTP ${res.status}`);
      }

      return await res.json();
    } catch (err) {
      if (fallbackFn) {
        return await fallbackFn();
      }
      throw err;
    }
  }

  // Auth & Directory - directly loads from Firestore / local dbStore, NO /api/auth/demo-users network request
  public async getDemoUsers(): Promise<User[]> {
    return dbStore.getDemoUsers();
  }

  public async login(email: string): Promise<User> {
    const user = await dbStore.getUserByEmail(email);
    if (!user) {
      throw new Error(`User with email ${email} not found.`);
    }
    return user;
  }

  // Classes & Students
  public async getClasses(): Promise<SchoolClass[]> {
    return this.request<SchoolClass[]>('/api/classes', {}, () => dbStore.getClasses());
  }

  public async getStudents(userId: string, classId: string = '10-A'): Promise<Student[]> {
    return this.request<Student[]>(
      `/api/students?classId=${encodeURIComponent(classId)}`,
      { headers: { 'x-user-id': userId } },
      () => dbStore.getStudentsByClass(classId)
    );
  }

  public async getStudentById(userId: string, studentId: string): Promise<Student> {
    return this.request<Student>(
      `/api/students/${encodeURIComponent(studentId)}`,
      { headers: { 'x-user-id': userId } },
      async () => {
        const s = await dbStore.getStudentById(studentId);
        if (!s) throw new Error('Student not found');
        return s;
      }
    );
  }

  // Attendance
  public async getStudentAttendance(
    userId: string,
    studentId: string,
    timeframe: string = 'overall'
  ): Promise<AttendanceSummary> {
    return this.request<AttendanceSummary>(
      `/api/attendance/summary?studentId=${encodeURIComponent(studentId)}&timeframe=${encodeURIComponent(timeframe)}`,
      { headers: { 'x-user-id': userId } },
      async () => {
        const sum = await dbStore.getStudentAttendance(studentId, timeframe as any);
        if (!sum) throw new Error('Attendance summary not found');
        return sum;
      }
    );
  }

  public async markAttendance(
    userId: string,
    data: { studentId: string; status: 'present' | 'absent' | 'late' | 'excused'; date: string; remarks?: string }
  ): Promise<any> {
    return this.request<any>(
      '/api/attendance/mark',
      {
        method: 'POST',
        headers: { 'x-user-id': userId },
        body: JSON.stringify(data),
      },
      async () => {
        const user = await dbStore.getUserById(userId);
        return dbStore.markAttendance(
          data.studentId,
          data.date,
          data.status === 'excused' ? 'absent' : data.status,
          user?.name || 'Staff Teacher',
          data.remarks
        );
      }
    );
  }

  // Timetable
  public async getTimetable(classId: string = '10-A', day?: string): Promise<DayTimetable | DayTimetable[]> {
    const url = day
      ? `/api/timetable/${encodeURIComponent(classId)}?day=${encodeURIComponent(day)}`
      : `/api/timetable/${encodeURIComponent(classId)}`;
    return this.request<DayTimetable | DayTimetable[]>(
      url,
      {},
      async () => {
        const tt = await dbStore.getTimetable(classId, day);
        return day ? tt[0] : tt;
      }
    );
  }

  // Escalations
  public async getEscalations(userId: string): Promise<EscalationRequest[]> {
    return this.request<EscalationRequest[]>(
      '/api/escalations',
      { headers: { 'x-user-id': userId } },
      () => dbStore.getEscalationRequests(userId)
    );
  }

  public async createEscalation(
    userId: string,
    payload: { category: EscalationRequest['category']; message: string; studentId?: string; studentName?: string }
  ): Promise<EscalationRequest> {
    return this.request<EscalationRequest>(
      '/api/escalations',
      {
        method: 'POST',
        headers: { 'x-user-id': userId },
        body: JSON.stringify(payload),
      },
      async () => {
        const user = await dbStore.getUserById(userId);
        return dbStore.createEscalationRequest({
          userId,
          userName: user?.name || 'Authorized Member',
          userRole: user?.role || 'parent',
          studentId: payload.studentId,
          studentName: payload.studentName,
          category: payload.category,
          message: payload.message,
        });
      }
    );
  }

  public async updateEscalationStatus(
    userId: string,
    id: string,
    status: EscalationRequest['status'],
    responseNotes?: string
  ): Promise<EscalationRequest> {
    return this.request<EscalationRequest>(
      `/api/escalations/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { 'x-user-id': userId },
        body: JSON.stringify({ status, responseNotes }),
      },
      async () => {
        const updated = await dbStore.updateEscalationStatus(id, status as any, responseNotes);
        if (!updated) throw new Error('Escalation not found');
        return updated;
      }
    );
  }

  // Announcements
  public async getAnnouncements(userId?: string): Promise<Announcement[]> {
    return this.request<Announcement[]>(
      '/api/announcements',
      { headers: userId ? { 'x-user-id': userId } : {} },
      async () => {
        const user = userId ? await dbStore.getUserById(userId) : null;
        return dbStore.getAnnouncements(user?.role);
      }
    );
  }

  // Analytics & Logs (Principal)
  public async getSchoolAnalytics(userId: string): Promise<SchoolAnalytics> {
    return this.request<SchoolAnalytics>(
      '/api/analytics',
      { headers: { 'x-user-id': userId } },
      async () => {
        const user = await dbStore.getUserById(userId);
        if (user?.role !== 'principal') {
          throw new Error('Unauthorized: Only School Principal can view analytics.');
        }
        return dbStore.getSchoolAttendance();
      }
    );
  }

  public async getActivityLogs(userId: string): Promise<ActivityLog[]> {
    return this.request<ActivityLog[]>(
      '/api/activity-logs',
      { headers: { 'x-user-id': userId } },
      async () => {
        const user = await dbStore.getUserById(userId);
        if (user?.role !== 'principal') {
          throw new Error('Unauthorized: Only School Principal can view activity logs.');
        }
        return dbStore.getActivityLogs(50);
      }
    );
  }

  // Action Confirmation
  public async confirmAction(userId: string, actionId: string, confirmed: boolean): Promise<any> {
    return this.request<any>(
      '/api/actions/confirm',
      {
        method: 'POST',
        headers: { 'x-user-id': userId },
        body: JSON.stringify({ actionId, confirmed }),
      },
      async () => ({ success: true, confirmed })
    );
  }

  // Gemini AI Chat
  public async sendChatMessage(
    userId: string,
    message: string,
    conversationHistory: ChatMessage[],
    context?: Record<string, any>
  ): Promise<{
    reply: string;
    toolCalls?: any[];
    pendingAction?: PendingAction;
    escalationCard?: any;
    context?: Record<string, any>;
  }> {
    return this.request<{
      reply: string;
      toolCalls?: any[];
      pendingAction?: PendingAction;
      escalationCard?: any;
      context?: Record<string, any>;
    }>('/api/chat', {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify({
        message,
        conversationHistory,
        context,
      }),
    });
  }
}

export const api = new ApiClient();

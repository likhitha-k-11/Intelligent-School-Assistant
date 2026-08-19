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

class ApiClient {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(errorData.error || `HTTP ${res.status}`);
    }

    return res.json();
  }

  // Auth & Directory
  public async getDemoUsers(): Promise<User[]> {
    return this.request<User[]>('/api/auth/demo-users');
  }

  public async login(email: string): Promise<User> {
    return this.request<User>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // Classes & Students
  public async getClasses(): Promise<SchoolClass[]> {
    return this.request<SchoolClass[]>('/api/classes');
  }

  public async getStudents(userId: string, classId: string = '10-A'): Promise<Student[]> {
    return this.request<Student[]>(`/api/students?classId=${encodeURIComponent(classId)}`, {
      headers: { 'x-user-id': userId },
    });
  }

  public async getStudentById(userId: string, studentId: string): Promise<Student> {
    return this.request<Student>(`/api/students/${encodeURIComponent(studentId)}`, {
      headers: { 'x-user-id': userId },
    });
  }

  // Attendance
  public async getStudentAttendance(
    userId: string,
    studentId: string,
    timeframe: string = 'overall'
  ): Promise<AttendanceSummary> {
    return this.request<AttendanceSummary>(
      `/api/attendance/summary?studentId=${encodeURIComponent(studentId)}&timeframe=${encodeURIComponent(timeframe)}`,
      {
        headers: { 'x-user-id': userId },
      }
    );
  }

  public async markAttendance(
    userId: string,
    data: { studentId: string; status: 'present' | 'absent' | 'late' | 'excused'; date: string; remarks?: string }
  ): Promise<any> {
    return this.request<any>('/api/attendance/mark', {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify(data),
    });
  }

  // Timetable
  public async getTimetable(classId: string = '10-A', day?: string): Promise<DayTimetable | DayTimetable[]> {
    const url = day
      ? `/api/timetable/${encodeURIComponent(classId)}?day=${encodeURIComponent(day)}`
      : `/api/timetable/${encodeURIComponent(classId)}`;
    return this.request<DayTimetable | DayTimetable[]>(url);
  }

  // Escalations
  public async getEscalations(userId: string): Promise<EscalationRequest[]> {
    return this.request<EscalationRequest[]>('/api/escalations', {
      headers: { 'x-user-id': userId },
    });
  }

  public async createEscalation(
    userId: string,
    payload: { category: EscalationRequest['category']; message: string; studentId?: string; studentName?: string }
  ): Promise<EscalationRequest> {
    return this.request<EscalationRequest>('/api/escalations', {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify(payload),
    });
  }

  public async updateEscalationStatus(
    userId: string,
    id: string,
    status: EscalationRequest['status'],
    responseNotes?: string
  ): Promise<EscalationRequest> {
    return this.request<EscalationRequest>(`/api/escalations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'x-user-id': userId },
      body: JSON.stringify({ status, responseNotes }),
    });
  }

  // Announcements
  public async getAnnouncements(userId?: string): Promise<Announcement[]> {
    return this.request<Announcement[]>('/api/announcements', {
      headers: userId ? { 'x-user-id': userId } : {},
    });
  }

  // Analytics & Logs (Principal)
  public async getSchoolAnalytics(userId: string): Promise<SchoolAnalytics> {
    return this.request<SchoolAnalytics>('/api/analytics', {
      headers: { 'x-user-id': userId },
    });
  }

  public async getActivityLogs(userId: string): Promise<ActivityLog[]> {
    return this.request<ActivityLog[]>('/api/activity-logs', {
      headers: { 'x-user-id': userId },
    });
  }

  // Action Confirmation
  public async confirmAction(userId: string, actionId: string, confirmed: boolean): Promise<any> {
    return this.request<any>('/api/actions/confirm', {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify({ actionId, confirmed }),
    });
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

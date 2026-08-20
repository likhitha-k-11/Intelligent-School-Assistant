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
  // Auth & Directory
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
    return dbStore.getClasses();
  }

  public async getStudents(userId: string, classId: string = '10-A'): Promise<Student[]> {
    const user = await dbStore.getUserById(userId);
    if (user?.role === 'student' || user?.role === 'parent') {
      const stu = await dbStore.getStudentById(user.studentId || 'stu_1');
      return stu ? [stu] : [];
    }
    return dbStore.getStudentsByClass(classId);
  }

  public async getStudentById(userId: string, studentId: string): Promise<Student> {
    const user = await dbStore.getUserById(userId);
    if (user?.role === 'student' && user.studentId !== studentId) {
      throw new Error('Unauthorized: Students can only view their own profile.');
    }
    if (user?.role === 'parent' && user.studentId !== studentId) {
      throw new Error("I’m sorry, but you don't have permission to access that student's information.");
    }
    const student = await dbStore.getStudentById(studentId);
    if (!student) {
      throw new Error(`Student with ID ${studentId} not found.`);
    }
    return student;
  }

  // Attendance
  public async getStudentAttendance(
    userId: string,
    studentId: string,
    timeframe: string = 'overall'
  ): Promise<AttendanceSummary> {
    const user = await dbStore.getUserById(userId);
    if (user?.role === 'student' && user.studentId !== studentId) {
      throw new Error('Unauthorized: Students can only view their own attendance.');
    }
    if (user?.role === 'parent' && user.studentId !== studentId) {
      throw new Error("I’m sorry, but you don't have permission to access that student's information.");
    }
    const summary = await dbStore.getStudentAttendance(studentId, timeframe as any);
    if (!summary) {
      throw new Error(`Attendance summary for student ${studentId} not found.`);
    }
    return summary;
  }

  public async markAttendance(
    userId: string,
    data: { studentId: string; status: 'present' | 'absent' | 'late' | 'excused'; date: string; remarks?: string }
  ): Promise<any> {
    const user = await dbStore.getUserById(userId);
    if (user?.role !== 'teacher' && user?.role !== 'principal') {
      throw new Error('Unauthorized: Only teachers and administrators can record attendance.');
    }
    return dbStore.markAttendance(
      data.studentId,
      data.date,
      data.status === 'excused' ? 'absent' : data.status,
      user.name || 'Staff Teacher',
      data.remarks
    );
  }

  // Timetable
  public async getTimetable(classId: string = '10-A', day?: string): Promise<DayTimetable | DayTimetable[]> {
    const tt = await dbStore.getTimetable(classId, day);
    return day ? tt[0] : tt;
  }

  // Escalations
  public async getEscalations(userId: string): Promise<EscalationRequest[]> {
    return dbStore.getEscalationRequests(userId);
  }

  public async createEscalation(
    userId: string,
    payload: { category: EscalationRequest['category']; message: string; studentId?: string; studentName?: string }
  ): Promise<EscalationRequest> {
    const user = await dbStore.getUserById(userId);
    return dbStore.createEscalationRequest({
      userId,
      userName: user?.name || 'Authorized Member',
      userRole: user?.role || 'parent',
      studentId: payload.studentId || user?.studentId,
      studentName: payload.studentName || (user?.role === 'student' ? user.name : 'Rahul Sharma'),
      category: payload.category,
      message: payload.message,
    });
  }

  public async updateEscalationStatus(
    userId: string,
    id: string,
    status: EscalationRequest['status'],
    responseNotes?: string
  ): Promise<EscalationRequest> {
    const user = await dbStore.getUserById(userId);
    if (user?.role !== 'teacher' && user?.role !== 'principal') {
      throw new Error('Unauthorized: Only teachers and administrators can update escalation status.');
    }
    const updated = await dbStore.updateEscalationStatus(id, status as any, responseNotes);
    if (!updated) {
      throw new Error(`Escalation ticket with ID ${id} not found.`);
    }
    return updated;
  }

  // Announcements
  public async getAnnouncements(userId?: string): Promise<Announcement[]> {
    const user = userId ? await dbStore.getUserById(userId) : null;
    return dbStore.getAnnouncements(user?.role);
  }

  // Analytics & Logs (Principal)
  public async getSchoolAnalytics(userId: string): Promise<SchoolAnalytics> {
    const user = await dbStore.getUserById(userId);
    if (user?.role !== 'principal') {
      throw new Error('Unauthorized: Only School Principal can view analytics.');
    }
    return dbStore.getSchoolAttendance();
  }

  public async getActivityLogs(userId: string): Promise<ActivityLog[]> {
    const user = await dbStore.getUserById(userId);
    if (user?.role !== 'principal') {
      throw new Error('Unauthorized: Only School Principal can view activity logs.');
    }
    return dbStore.getActivityLogs(50);
  }

  // Action Confirmation
  public async confirmAction(userId: string, actionId: string, confirmed: boolean): Promise<any> {
    return { success: true, actionId, confirmed };
  }

  // Assistant Chat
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
    const user = await dbStore.getUserById(userId);
    const lower = message.toLowerCase();

    // 1. Parent Privacy: Inquiring about non-ward (e.g. Amit Verma)
    if (user?.role === 'parent' && (lower.includes('amit') || lower.includes('amit verma'))) {
      return {
        reply: "I’m sorry, but you don't have permission to access that student's information.",
        toolCalls: [
          {
            toolName: 'getStudentAttendance',
            args: { studentId: 'stu_4', studentName: 'Amit Verma' },
            status: 'denied',
            result: { error: 'Access denied. Parent privacy enforcement blocked inquiry for unlinked student.' },
          },
        ],
      };
    }

    // 2. Teacher Attendance: "Mark Rahul Sharma absent today"
    if ((user?.role === 'teacher' || user?.role === 'principal') && lower.includes('mark') && (lower.includes('absent') || lower.includes('present'))) {
      const statusToMark = lower.includes('absent') ? 'absent' : 'present';
      const studentName = 'Rahul Sharma';
      const studentId = 'stu_1';
      const dateStr = new Date().toISOString().split('T')[0];

      return {
        reply: `${studentName} will be marked ${statusToMark} for today. Please confirm to apply this change to the school records:`,
        pendingAction: {
          id: `act_${Date.now()}`,
          type: 'mark_attendance',
          title: 'Confirm Attendance Update',
          description: `${studentName} will be marked ${statusToMark} for today.`,
          payload: {
            studentId,
            studentName,
            status: statusToMark,
            date: dateStr,
          },
          requiresRole: ['teacher', 'principal'],
        },
        toolCalls: [
          {
            toolName: 'markAttendanceIntent',
            args: { studentName, status: statusToMark, date: 'today' },
            status: 'success',
            result: { requiresConfirmation: true, summary: `${studentName} will be marked ${statusToMark} for today.` },
          },
        ],
      };
    }

    // 3. Attendance Inquiry
    if (lower.includes('attendance') || lower.includes('percentage') || lower.includes('absent') || lower.includes('present')) {
      const targetStudentId = user?.studentId || context?.lastQueriedStudentId || 'stu_1';
      const timeframe = lower.includes('last month') ? 'month' : 'overall';
      const summary = await dbStore.getStudentAttendance(targetStudentId, timeframe as any);

      if (summary) {
        return {
          reply: `${summary.studentName}'s attendance is ${summary.percentage}% (${summary.presentDays} days present, ${summary.absentDays} days absent out of ${summary.totalDays} academic days).`,
          toolCalls: [
            {
              toolName: 'getStudentAttendance',
              args: { studentId: targetStudentId, timeframe },
              status: 'success',
              result: summary,
            },
          ],
          context: {
            lastQueriedStudentId: targetStudentId,
            lastQueriedStudentName: summary.studentName,
          },
        };
      }
    }

    // 4. Timetable Inquiry
    if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('class') || lower.includes('period')) {
      const tt = await dbStore.getTimetable('10-A');
      const today = 'Monday';
      const dayData = tt.find(d => d.day === today) || tt[0];
      return {
        reply: `Here is the schedule for Class 10-A (${dayData.day}):\n` +
          dayData.periods.map(p => `• Period ${p.periodNumber} (${p.startTime} - ${p.endTime}): ${p.subject} with ${p.teacherName} in ${p.roomNumber}`).join('\n'),
        toolCalls: [
          {
            toolName: 'getTimetable',
            args: { classId: '10-A', day: dayData.day },
            status: 'success',
            result: dayData,
          },
        ],
      };
    }

    // 5. Announcements Inquiry
    if (lower.includes('announcement') || lower.includes('circular') || lower.includes('notice') || lower.includes('exam')) {
      const notices = await dbStore.getAnnouncements(user?.role);
      return {
        reply: `Here are the latest school notices:\n` +
          notices.slice(0, 3).map(n => `• [${n.category}] ${n.title}: ${n.content}`).join('\n\n'),
        toolCalls: [
          {
            toolName: 'getAnnouncements',
            args: { role: user?.role },
            status: 'success',
            result: notices,
          },
        ],
      };
    }

    // Default conversational reply
    return {
      reply: `I can help you with student attendance records, timetables, circulars, or support tickets. What would you like to check?`,
    };
  }
}

export const api = new ApiClient();


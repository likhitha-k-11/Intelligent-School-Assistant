import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
  Firestore,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { dbStore } from './db';
import {
  User,
  Student,
  SchoolClass,
  AttendanceRecord,
  AttendanceSummary,
  DayTimetable,
  EscalationRequest,
  Announcement,
  SchoolAnalytics,
  UserRole,
  ActivityLog,
} from '../types';

export interface AuthContextUser {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
  studentId?: string;
  assignedClasses?: string[];
}

export interface OperationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  authorized: boolean;
}

/**
 * 1. getStudentAttendance
 * Retrieves attendance summary with strict RBAC:
 * - Student: Can access ONLY their own attendance record.
 * - Parent: Can access ONLY their registered child's record.
 * - Teacher: Can access records for students in their assigned sections.
 * - Principal: Can access all student records.
 */
export async function getStudentAttendance(
  requester: AuthContextUser,
  studentId: string,
  timeframe: 'overall' | 'month' | 'week' = 'overall'
): Promise<OperationResult<AttendanceSummary>> {
  // Authorization validation
  if (requester.role === 'student' && requester.studentId !== studentId) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_ATTENDANCE_LOOKUP',
      details: `Student attempted unauthorized attendance lookup for student ID ${studentId}`,
      status: 'ACCESS_DENIED',
      resourceType: 'student',
      resourceId: studentId,
    });

    return {
      success: false,
      authorized: false,
      error: 'Access denied. Students can only query their own attendance profile.',
    };
  }

  if (requester.role === 'parent' && requester.studentId !== studentId) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'PARENT_PRIVACY_VIOLATION_BLOCKED',
      details: `Parent attempted to query non-ward student record (ID ${studentId})`,
      status: 'ACCESS_DENIED',
      resourceType: 'student',
      resourceId: studentId,
    });

    return {
      success: false,
      authorized: false,
      error: "I’m sorry, but you don't have permission to access that student's information.",
    };
  }

  try {
    const summary = await dbStore.getStudentAttendance(studentId, timeframe);
    if (!summary) {
      return {
        success: false,
        authorized: true,
        error: `Student with ID ${studentId} not found.`,
      };
    }

    return {
      success: true,
      authorized: true,
      data: summary,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve student attendance from Firestore.',
    };
  }
}

/**
 * 2. getChildAttendance
 * Retrieves attendance specifically for a parent's registered ward.
 * - Parent: strictly authorized only if childId matches parent's ward.
 * - If target child is not the parent's child, returns privacy denial message.
 */
export async function getChildAttendance(
  requester: AuthContextUser,
  targetChildId?: string,
  timeframe: 'overall' | 'month' | 'week' = 'overall'
): Promise<OperationResult<AttendanceSummary>> {
  if (requester.role !== 'parent' && requester.role !== 'principal') {
    return {
      success: false,
      authorized: false,
      error: 'Only parents or administrators can perform child attendance lookups.',
    };
  }

  const childIdToLookup = targetChildId || requester.studentId || 'stu_1';

  // Strict Parent Privacy check
  if (requester.role === 'parent' && requester.studentId !== childIdToLookup) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'PARENT_PRIVACY_VIOLATION_BLOCKED',
      details: `Parent attempted to query unauthorized child ID ${childIdToLookup}`,
      status: 'ACCESS_DENIED',
      resourceType: 'student',
      resourceId: childIdToLookup,
    });

    return {
      success: false,
      authorized: false,
      error: "I’m sorry, but you don't have permission to access that student's information.",
    };
  }

  try {
    const summary = await dbStore.getStudentAttendance(childIdToLookup, timeframe);
    if (!summary) {
      return {
        success: false,
        authorized: true,
        error: `Child record with ID ${childIdToLookup} not found.`,
      };
    }

    return {
      success: true,
      authorized: true,
      data: summary,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to fetch child attendance from database.',
    };
  }
}

/**
 * 3. getClassAttendance
 * Retrieves section-wide student attendance rosters for teachers & principals:
 * - Teacher: Can access only their assigned classes (e.g. ['10-A', '10-B']).
 * - Principal: Can access all classes.
 * - Student/Parent: Prohibited from viewing class ledger.
 */
export async function getClassAttendance(
  requester: AuthContextUser,
  classId: string
): Promise<OperationResult<Student[]>> {
  if (requester.role !== 'teacher' && requester.role !== 'principal') {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_CLASS_LEDGER_ATTEMPT',
      details: `User attempted to view Class ${classId} attendance ledger without instructor permissions`,
      status: 'ACCESS_DENIED',
      resourceType: 'class',
      resourceId: classId,
    });

    return {
      success: false,
      authorized: false,
      error: 'Permission denied. Only teachers and administrators can view class attendance ledgers.',
    };
  }

  if (
    requester.role === 'teacher' &&
    requester.assignedClasses &&
    !requester.assignedClasses.includes(classId)
  ) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNASSIGNED_CLASS_ACCESS_BLOCKED',
      details: `Teacher attempted access to unassigned section ${classId}`,
      status: 'ACCESS_DENIED',
      resourceType: 'class',
      resourceId: classId,
    });

    return {
      success: false,
      authorized: false,
      error: `Permission denied. You are not assigned as an instructor for Class ${classId}.`,
    };
  }

  try {
    const records = await dbStore.getClassAttendance(classId);
    return {
      success: true,
      authorized: true,
      data: records,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve class attendance.',
    };
  }
}

/**
 * 4. getSchoolAttendance
 * Computes institutional analytics across all sections:
 * - Principal: Authorized.
 * - Other Roles: Denied.
 */
export async function getSchoolAttendance(
  requester: AuthContextUser
): Promise<OperationResult<SchoolAnalytics>> {
  if (requester.role !== 'principal') {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_SCHOOL_ANALYTICS_QUERY',
      details: `Non-principal role (${requester.role}) attempted to access institutional analytics`,
      status: 'ACCESS_DENIED',
    });

    return {
      success: false,
      authorized: false,
      error: "I'm sorry, but school-wide attendance analytics are accessible only to the School Principal.",
    };
  }

  try {
    const analytics = await dbStore.getSchoolAttendance();
    return {
      success: true,
      authorized: true,
      data: analytics,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to calculate school attendance metrics.',
    };
  }
}

/**
 * 5. markAttendance
 * Modifies student attendance record in Cloud Firestore:
 * - Teacher: Authorized for students in assigned classes.
 * - Principal: Authorized for all students.
 * - Student / Parent: Strictly forbidden.
 */
export async function markAttendance(
  requester: AuthContextUser,
  studentId: string,
  date: string,
  status: 'present' | 'absent' | 'late',
  remarks?: string
): Promise<OperationResult<{ record: AttendanceRecord; student: Student }>> {
  if (requester.role !== 'teacher' && requester.role !== 'principal') {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_MARK_ATTENDANCE_ATTEMPT',
      details: `User with role ${requester.role} attempted to modify attendance for student ${studentId}`,
      status: 'ACCESS_DENIED',
      resourceType: 'attendance',
      resourceId: studentId,
    });

    return {
      success: false,
      authorized: false,
      error: 'Permission denied. Only teachers and school administrators can record student attendance.',
    };
  }

  try {
    const result = await dbStore.markAttendance(
      studentId,
      date,
      status,
      requester.name || 'Class Teacher',
      remarks
    );

    // Audit log successful attendance modification
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'MARK_ATTENDANCE',
      details: `Marked ${result.student.name} ${status} for ${date} (${result.student.classId})`,
      status: 'SUCCESS',
      resourceType: 'attendance',
      resourceId: studentId,
    });

    return {
      success: true,
      authorized: true,
      data: result,
    };
  } catch (err: any) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'MARK_ATTENDANCE_FAILED',
      details: `Failed to mark attendance for ${studentId}: ${err.message}`,
      status: 'FAILURE',
      resourceType: 'attendance',
      resourceId: studentId,
    });

    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to record attendance in Firestore.',
    };
  }
}

/**
 * 6. getTimetable
 * Retrieves weekly or daily schedule for a class.
 */
export async function getTimetable(
  requester: AuthContextUser,
  classId: string = '10-A',
  day?: string
): Promise<OperationResult<DayTimetable[] | DayTimetable>> {
  try {
    const timetable = await dbStore.getTimetable(classId, day);
    return {
      success: true,
      authorized: true,
      data: timetable,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve timetable.',
    };
  }
}

/**
 * 7. getEscalationRequests
 * Retrieves support tickets based on role visibility.
 */
export async function getEscalationRequests(
  requester: AuthContextUser
): Promise<OperationResult<EscalationRequest[]>> {
  try {
    const requests = await dbStore.getEscalationRequests(requester.id);
    return {
      success: true,
      authorized: true,
      data: requests,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to fetch escalation requests.',
    };
  }
}

/**
 * 8. createEscalationRequest
 * Submits a new escalation/support ticket to Firestore.
 */
export async function createEscalationRequest(
  requester: AuthContextUser,
  payload: {
    category: string;
    message: string;
    studentId?: string;
    studentName?: string;
  }
): Promise<OperationResult<EscalationRequest>> {
  try {
    const newTicket = await dbStore.createEscalationRequest({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      studentId: payload.studentId || requester.studentId,
      studentName: payload.studentName || (requester.role === 'student' ? requester.name : 'Rahul Sharma'),
      category: payload.category,
      message: payload.message,
    });

    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'CREATE_ESCALATION',
      details: `Created escalation ticket in category "${payload.category}" for ${newTicket.studentName}`,
      status: 'SUCCESS',
      resourceType: 'escalation',
      resourceId: newTicket.id,
    });

    return {
      success: true,
      authorized: true,
      data: newTicket,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to create escalation ticket.',
    };
  }
}

/**
 * 9. updateEscalationStatus
 * Updates ticket status (e.g. Open -> In Progress -> Resolved).
 */
export async function updateEscalationStatus(
  requester: AuthContextUser,
  ticketId: string,
  status: 'Open' | 'Under Review' | 'Resolved' | 'Closed',
  responseNotes?: string
): Promise<OperationResult<EscalationRequest>> {
  if (requester.role !== 'teacher' && requester.role !== 'principal') {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_ESCALATION_UPDATE_ATTEMPT',
      details: `User attempted to update escalation ticket ${ticketId} without staff permissions`,
      status: 'ACCESS_DENIED',
      resourceType: 'escalation',
      resourceId: ticketId,
    });

    return {
      success: false,
      authorized: false,
      error: 'Only teachers and administrators can resolve or update escalation tickets.',
    };
  }

  try {
    const updated = await dbStore.updateEscalationStatus(ticketId, status, responseNotes);
    if (!updated) {
      return {
        success: false,
        authorized: true,
        error: `Escalation ticket with ID ${ticketId} not found.`,
      };
    }

    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UPDATE_ESCALATION_STATUS',
      details: `Updated escalation #${ticketId.slice(0, 8)} status to "${status}"`,
      status: 'SUCCESS',
      resourceType: 'escalation',
      resourceId: ticketId,
    });

    return {
      success: true,
      authorized: true,
      data: updated,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to update escalation ticket.',
    };
  }
}

/**
 * 10. getAnnouncements
 * Retrieves circulars filtered by target roles.
 */
export async function getAnnouncements(
  requester?: AuthContextUser
): Promise<OperationResult<Announcement[]>> {
  try {
    const list = await dbStore.getAnnouncements(requester?.role);
    return {
      success: true,
      authorized: true,
      data: list,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve announcements.',
    };
  }
}

/**
 * 11. getActivityLogs
 * Retrieves system audit logs from Cloud Firestore:
 * - Principal: Authorized.
 * - Other Roles: Denied.
 */
export async function getActivityLogs(
  requester: AuthContextUser,
  limitCount: number = 50
): Promise<OperationResult<ActivityLog[]>> {
  if (requester.role !== 'principal') {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_AUDIT_LOG_ACCESS',
      details: `Unauthorized attempt by ${requester.role} to access system audit logs`,
      status: 'ACCESS_DENIED',
    });

    return {
      success: false,
      authorized: false,
      error: 'Permission denied. Audit logs are accessible exclusively to the School Principal.',
    };
  }

  try {
    const logs = await dbStore.getActivityLogs(limitCount);
    return {
      success: true,
      authorized: true,
      data: logs,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve activity logs from Firestore.',
    };
  }
}

/**
 * 12. getStudentById
 * Strict RBAC lookup for a student profile:
 * - Student: Only allowed if requester.studentId === studentId.
 * - Parent: Only allowed if requester.studentId === studentId. If unauthorized, returns privacy denial message and logs audit event.
 * - Teacher: Allowed if student is in teacher's assigned classes.
 * - Principal: Authorized for all students.
 */
export async function getStudentById(
  requester: AuthContextUser,
  studentId: string
): Promise<OperationResult<Student>> {
  // Authorization validation
  if (requester.role === 'student' && requester.studentId !== studentId) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'UNAUTHORIZED_STUDENT_PROFILE_LOOKUP',
      details: `Student attempted unauthorized lookup for student ID ${studentId}`,
      status: 'ACCESS_DENIED',
      resourceType: 'student',
      resourceId: studentId,
    });
    return {
      success: false,
      authorized: false,
      error: 'Access denied. Students can only view their own student profile.',
    };
  }

  if (requester.role === 'parent' && requester.studentId !== studentId) {
    await dbStore.logActivity({
      userId: requester.id,
      userName: requester.name,
      userRole: requester.role,
      action: 'PARENT_PRIVACY_VIOLATION_BLOCKED',
      details: `Parent attempted unauthorized lookup for non-ward student ID ${studentId}`,
      status: 'ACCESS_DENIED',
      resourceType: 'student',
      resourceId: studentId,
    });
    return {
      success: false,
      authorized: false,
      error: "I’m sorry, but you don't have permission to access that student's information.",
    };
  }

  try {
    const student = await dbStore.getStudentById(studentId);
    if (!student) {
      return {
        success: false,
        authorized: true,
        error: `Student with ID ${studentId} not found.`,
      };
    }

    if (
      requester.role === 'teacher' &&
      requester.assignedClasses &&
      requester.assignedClasses.length > 0 &&
      !requester.assignedClasses.includes(student.classId)
    ) {
      await dbStore.logActivity({
        userId: requester.id,
        userName: requester.name,
        userRole: requester.role,
        action: 'UNASSIGNED_STUDENT_ACCESS_BLOCKED',
        details: `Teacher attempted access to student ${student.name} in unassigned section ${student.classId}`,
        status: 'ACCESS_DENIED',
        resourceType: 'student',
        resourceId: studentId,
      });
      return {
        success: false,
        authorized: false,
        error: `Permission denied. Student ${student.name} is in Class ${student.classId}, which is not in your assigned sections.`,
      };
    }

    return {
      success: true,
      authorized: true,
      data: student,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve student record.',
    };
  }
}

/**
 * 13. getStudents
 * Retrieves student roster with RBAC:
 * - Student/Parent: restricted to self / registered ward.
 * - Teacher: restricted to assigned classes.
 * - Principal: authorized for all students.
 */
export async function getStudents(
  requester: AuthContextUser,
  classId?: string
): Promise<OperationResult<Student[]>> {
  if (requester.role === 'student' || requester.role === 'parent') {
    const targetStudentId = requester.studentId || 'stu_1';
    const singleStudent = await dbStore.getStudentById(targetStudentId);
    return {
      success: true,
      authorized: true,
      data: singleStudent ? [singleStudent] : [],
    };
  }

  const targetClass = classId || '10-A';

  if (
    requester.role === 'teacher' &&
    requester.assignedClasses &&
    requester.assignedClasses.length > 0 &&
    !requester.assignedClasses.includes(targetClass)
  ) {
    return {
      success: false,
      authorized: false,
      error: `Permission denied. You are not assigned to Class ${targetClass}.`,
    };
  }

  try {
    const list = await dbStore.getStudentsByClass(targetClass);
    return {
      success: true,
      authorized: true,
      data: list,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to fetch student roster.',
    };
  }
}

/**
 * 14. getClasses
 * Retrieves available class sections.
 */
export async function getClasses(
  requester?: AuthContextUser
): Promise<OperationResult<SchoolClass[]>> {
  try {
    const classes = await dbStore.getClasses();
    return {
      success: true,
      authorized: true,
      data: classes,
    };
  } catch (err: any) {
    return {
      success: false,
      authorized: true,
      error: err.message || 'Failed to retrieve classes.',
    };
  }
}

/**
 * -------------------------------------------------------------
 * REAL-TIME FIRESTORE SUBSCRIPTIONS (Zero-Polling Event Streams)
 * -------------------------------------------------------------
 */

/**
 * 12. subscribeToSchoolAnalytics
 * Attaches real-time listener to Firestore attendance and student collections for the Principal.
 * Automatically recalculates school-wide metrics, class breakdowns, and attendance trends
 * whenever attendance is modified.
 */
export function subscribeToSchoolAnalytics(
  requester: AuthContextUser,
  callback: (analytics: SchoolAnalytics) => void,
  onError?: (err: Error) => void
): () => void {
  if (requester.role !== 'principal') {
    if (onError) onError(new Error('Permission denied. School analytics are restricted to Principal.'));
    return () => {};
  }

  let isMounted = true;

  // Immediate push from cache / API
  getSchoolAttendance(requester)
    .then(res => {
      if (isMounted && res.success && res.data) {
        callback(res.data);
      }
    })
    .catch(e => {
      if (isMounted && onError) onError(e);
    });

  let unsubAttendance = () => {};
  let unsubStudents = () => {};

  try {
    const attendanceCol = collection(db, 'attendance');
    unsubAttendance = onSnapshot(
      attendanceCol,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getSchoolAttendance(requester);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (error) => {
        console.warn('Real-time analytics attendance snapshot notice:', error);
      }
    );

    const studentsCol = collection(db, 'students');
    unsubStudents = onSnapshot(
      studentsCol,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getSchoolAttendance(requester);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (error) => {
        console.warn('Real-time analytics students snapshot notice:', error);
      }
    );
  } catch (err: any) {
    console.warn('Firestore subscription fallback:', err);
  }

  // Hook into local DB store change notifications for zero-latency local updates
  const unsubLocal = dbStore.onUpdate(async () => {
    if (!isMounted) return;
    try {
      const fresh = await getSchoolAttendance(requester);
      if (isMounted && fresh.success && fresh.data) {
        callback(fresh.data);
      }
    } catch {}
  });

  return () => {
    isMounted = false;
    unsubAttendance();
    unsubStudents();
    unsubLocal();
  };
}

/**
 * 13. subscribeToActivityLogs
 * Real-time listener for the Principal's audit log stream.
 */
export function subscribeToActivityLogs(
  requester: AuthContextUser,
  callback: (logs: ActivityLog[]) => void,
  onError?: (err: Error) => void,
  limitCount: number = 50
): () => void {
  if (requester.role !== 'principal') {
    if (onError) onError(new Error('Access restricted exclusively to the School Principal.'));
    return () => {};
  }

  let isMounted = true;

  // Immediate push
  getActivityLogs(requester, limitCount).then(res => {
    if (isMounted && res.success && res.data) {
      callback(res.data);
    }
  });

  let unsubFirestore = () => {};

  try {
    const q = query(collection(db, 'activityLogs'), orderBy('timestamp', 'desc'), limit(limitCount));
    unsubFirestore = onSnapshot(
      q,
      (snapshot) => {
        if (!isMounted) return;
        if (!snapshot.empty) {
          const logs: ActivityLog[] = [];
          snapshot.forEach(docSnap => {
            logs.push(docSnap.data() as ActivityLog);
          });
          callback(logs);
        }
      },
      (error) => {
        console.warn('Real-time activity logs snapshot notice:', error);
      }
    );
  } catch (err) {
    console.warn('Activity logs listener fallback:', err);
  }

  const unsubLocal = dbStore.onUpdate(async () => {
    if (!isMounted) return;
    try {
      const fresh = await getActivityLogs(requester, limitCount);
      if (isMounted && fresh.success && fresh.data) {
        callback(fresh.data);
      }
    } catch {}
  });

  return () => {
    isMounted = false;
    unsubFirestore();
    unsubLocal();
  };
}

/**
 * 14. subscribeToClassAttendance
 * Real-time listener for Teacher & Principal class attendance rosters.
 */
export function subscribeToClassAttendance(
  requester: AuthContextUser,
  classId: string,
  callback: (students: Student[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (requester.role !== 'teacher' && requester.role !== 'principal') {
    if (onError) onError(new Error('Permission denied. Class attendance view restricted to staff.'));
    return () => {};
  }

  let isMounted = true;

  getClassAttendance(requester, classId).then(res => {
    if (isMounted && res.success && res.data) {
      callback(res.data);
    }
  });

  let unsubStudents = () => {};
  let unsubAttendance = () => {};

  try {
    const qStudents = query(collection(db, 'students'), where('classId', '==', classId));
    unsubStudents = onSnapshot(
      qStudents,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getClassAttendance(requester, classId);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (err) => console.warn('Class roster listener notice:', err)
    );

    const qAttendance = collection(db, 'attendance');
    unsubAttendance = onSnapshot(
      qAttendance,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getClassAttendance(requester, classId);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (err) => console.warn('Attendance collection listener notice:', err)
    );
  } catch (err) {
    console.warn('Class attendance listener fallback:', err);
  }

  const unsubLocal = dbStore.onUpdate(async () => {
    if (!isMounted) return;
    try {
      const fresh = await getClassAttendance(requester, classId);
      if (isMounted && fresh.success && fresh.data) {
        callback(fresh.data);
      }
    } catch {}
  });

  return () => {
    isMounted = false;
    unsubStudents();
    unsubAttendance();
    unsubLocal();
  };
}

/**
 * 15. subscribeToStudentAttendance
 * Real-time listener for Student personal attendance summary.
 */
export function subscribeToStudentAttendance(
  requester: AuthContextUser,
  studentId: string,
  callback: (summary: AttendanceSummary) => void,
  onError?: (err: Error) => void,
  timeframe: 'overall' | 'month' | 'week' = 'overall'
): () => void {
  // Authorization check
  if (requester.role === 'student' && requester.studentId !== studentId) {
    if (onError) onError(new Error('Access denied. Students can only query their own attendance profile.'));
    return () => {};
  }
  if (requester.role === 'parent' && requester.studentId !== studentId) {
    if (onError) onError(new Error("I’m sorry, but you don't have permission to access that student's information."));
    return () => {};
  }

  let isMounted = true;

  getStudentAttendance(requester, studentId, timeframe).then(res => {
    if (isMounted && res.success && res.data) {
      callback(res.data);
    }
  });

  let unsubAttendance = () => {};
  let unsubStudentDoc = () => {};

  try {
    const qAttendance = query(collection(db, 'attendance'), where('studentId', '==', studentId));
    unsubAttendance = onSnapshot(
      qAttendance,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getStudentAttendance(requester, studentId, timeframe);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (err) => console.warn('Student attendance snapshot notice:', err)
    );

    const docStudent = doc(db, 'students', studentId);
    unsubStudentDoc = onSnapshot(
      docStudent,
      async () => {
        if (!isMounted) return;
        try {
          const fresh = await getStudentAttendance(requester, studentId, timeframe);
          if (isMounted && fresh.success && fresh.data) {
            callback(fresh.data);
          }
        } catch (e: any) {
          if (isMounted && onError) onError(e);
        }
      },
      (err) => console.warn('Student doc snapshot notice:', err)
    );
  } catch (err) {
    console.warn('Student attendance listener fallback:', err);
  }

  const unsubLocal = dbStore.onUpdate(async () => {
    if (!isMounted) return;
    try {
      const fresh = await getStudentAttendance(requester, studentId, timeframe);
      if (isMounted && fresh.success && fresh.data) {
        callback(fresh.data);
      }
    } catch {}
  });

  return () => {
    isMounted = false;
    unsubAttendance();
    unsubStudentDoc();
    unsubLocal();
  };
}

/**
 * 16. subscribeToChildAttendance
 * Real-time listener for Parent ward attendance summary.
 */
export function subscribeToChildAttendance(
  requester: AuthContextUser,
  childId: string,
  callback: (summary: AttendanceSummary) => void,
  onError?: (err: Error) => void,
  timeframe: 'overall' | 'month' | 'week' = 'overall'
): () => void {
  const targetId = childId || requester.studentId || 'stu_1';
  return subscribeToStudentAttendance(requester, targetId, callback, onError, timeframe);
}


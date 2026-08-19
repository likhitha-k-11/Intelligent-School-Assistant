import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  Firestore,
} from 'firebase/firestore';
import { db as firestoreDb } from './firebase';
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
  PendingAction,
  UserRole,
  ActivityLog,
} from '../types';

class SchoolDatabaseStore {
  private activityLogs: ActivityLog[] = [
    {
      id: 'log_init_1',
      userId: 'usr_teacher_1',
      userName: 'Mrs. Ananya Sen',
      userRole: 'teacher',
      action: 'MARK_ATTENDANCE',
      details: 'Marked Rahul Sharma present for session today (Class 10-A)',
      status: 'SUCCESS',
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      resourceType: 'attendance',
      resourceId: 'stu_1',
    },
    {
      id: 'log_init_2',
      userId: 'usr_parent_1',
      userName: 'Priya Sharma',
      userRole: 'parent',
      action: 'UNAUTHORIZED_ATTENDANCE_LOOKUP',
      details: 'Attempted to query attendance profile for student Amit Verma (stu_4)',
      status: 'ACCESS_DENIED',
      timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
      resourceType: 'student',
      resourceId: 'stu_4',
    },
    {
      id: 'log_init_3',
      userId: 'usr_parent_1',
      userName: 'Priya Sharma',
      userRole: 'parent',
      action: 'CREATE_ESCALATION',
      details: 'Raised ticket #ESC-8841 regarding attendance percentage discrepancy',
      status: 'SUCCESS',
      timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      resourceType: 'escalation',
      resourceId: 'esc_1',
    },
    {
      id: 'log_init_4',
      userId: 'usr_teacher_1',
      userName: 'Mrs. Ananya Sen',
      userRole: 'teacher',
      action: 'UPDATE_ESCALATION_STATUS',
      details: 'Updated ticket #ESC-8841 status to Under Review with response notes',
      status: 'SUCCESS',
      timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      resourceType: 'escalation',
      resourceId: 'esc_1',
    },
  ];
  private users: User[] = [
    {
      id: 'usr_student_1',
      name: 'Rahul Sharma',
      email: 'student@xyzschool.demo',
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      studentId: 'stu_1',
      phone: '+91 98765 43210',
    },
    {
      id: 'usr_parent_1',
      name: 'Priya Sharma',
      email: 'parent@xyzschool.demo',
      role: 'parent',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      studentId: 'stu_1',
      phone: '+91 98765 43211',
    },
    {
      id: 'usr_teacher_1',
      name: 'Mrs. Ananya Sen',
      email: 'teacher@xyzschool.demo',
      role: 'teacher',
      avatar: 'https://images.unsplash.com/photo-1580894732470-bf214828f731?w=150&auto=format&fit=crop&q=80',
      assignedClasses: ['10-A', '10-B'],
      phone: '+91 98765 43212',
    },
    {
      id: 'usr_principal_1',
      name: 'Dr. V. K. Malhotra',
      email: 'principal@xyzschool.demo',
      role: 'principal',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      phone: '+91 98765 43213',
    },
  ];

  private students: Student[] = [
    {
      id: 'stu_1',
      name: 'Rahul Sharma',
      rollNo: 14,
      classId: '10-A',
      parentId: 'usr_parent_1',
      parentEmail: 'parent@xyzschool.demo',
      attendancePercentage: 88,
      statusToday: 'present',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      dob: '2010-04-12',
      bloodGroup: 'B+',
      emergencyContact: '+91 98765 43211',
    },
    {
      id: 'stu_2',
      name: 'Sneha Patel',
      rollNo: 15,
      classId: '10-A',
      parentId: 'usr_parent_2',
      parentEmail: 'parent.sneha@xyzschool.demo',
      attendancePercentage: 94,
      statusToday: 'present',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      dob: '2010-06-20',
      bloodGroup: 'O+',
      emergencyContact: '+91 98765 11223',
    },
    {
      id: 'stu_3',
      name: 'Aarav Mehta',
      rollNo: 1,
      classId: '10-A',
      parentId: 'usr_parent_3',
      parentEmail: 'parent.aarav@xyzschool.demo',
      attendancePercentage: 92,
      statusToday: 'absent',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
      dob: '2010-01-15',
      bloodGroup: 'A+',
      emergencyContact: '+91 98765 33445',
    },
    {
      id: 'stu_4',
      name: 'Amit Verma',
      rollNo: 2,
      classId: '10-B',
      parentId: 'usr_parent_amit',
      parentEmail: 'parent.amit@xyzschool.demo',
      attendancePercentage: 76,
      statusToday: 'present',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      dob: '2010-09-08',
      bloodGroup: 'AB+',
      emergencyContact: '+91 98765 99887',
    },
    {
      id: 'stu_5',
      name: 'Riya Mukherjee',
      rollNo: 3,
      classId: '10-B',
      parentId: 'usr_parent_riya',
      parentEmail: 'parent.riya@xyzschool.demo',
      attendancePercentage: 90,
      statusToday: 'present',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      dob: '2010-11-25',
      bloodGroup: 'O-',
      emergencyContact: '+91 98765 55667',
    },
    {
      id: 'stu_6',
      name: 'Devansh Roy',
      rollNo: 4,
      classId: '10-C',
      parentId: 'usr_parent_devansh',
      parentEmail: 'parent.devansh@xyzschool.demo',
      attendancePercentage: 82,
      statusToday: 'absent',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
      dob: '2010-02-18',
      bloodGroup: 'A-',
      emergencyContact: '+91 98765 77889',
    },
  ];

  private parents = [
    {
      id: 'usr_parent_1',
      name: 'Priya Sharma',
      email: 'parent@xyzschool.demo',
      childStudentId: 'stu_1',
      childName: 'Rahul Sharma',
      phone: '+91 98765 43211',
    },
    {
      id: 'usr_parent_2',
      name: 'Kavita Patel',
      email: 'parent.sneha@xyzschool.demo',
      childStudentId: 'stu_2',
      childName: 'Sneha Patel',
      phone: '+91 98765 11223',
    },
    {
      id: 'usr_parent_3',
      name: 'Rajesh Mehta',
      email: 'parent.aarav@xyzschool.demo',
      childStudentId: 'stu_3',
      childName: 'Aarav Mehta',
      phone: '+91 98765 33445',
    },
    {
      id: 'usr_parent_amit',
      name: 'Sunil Verma',
      email: 'parent.amit@xyzschool.demo',
      childStudentId: 'stu_4',
      childName: 'Amit Verma',
      phone: '+91 98765 99887',
    },
  ];

  private teachers = [
    {
      id: 'usr_teacher_1',
      name: 'Mrs. Ananya Sen',
      email: 'teacher@xyzschool.demo',
      assignedClasses: ['10-A', '10-B'],
      department: 'Mathematics & Science',
    },
  ];

  private classes: SchoolClass[] = [
    {
      id: '10-A',
      name: 'Grade 10 - Section A',
      grade: '10',
      section: 'A',
      classTeacherName: 'Mrs. Ananya Sen',
      classTeacherId: 'usr_teacher_1',
      totalStudents: 32,
      roomNumber: 'Room 204, North Wing',
    },
    {
      id: '10-B',
      name: 'Grade 10 - Section B',
      grade: '10',
      section: 'B',
      classTeacherName: 'Mr. Rohan Gupta',
      classTeacherId: 'usr_teacher_2',
      totalStudents: 30,
      roomNumber: 'Room 205, North Wing',
    },
    {
      id: '10-C',
      name: 'Grade 10 - Section C',
      grade: '10',
      section: 'C',
      classTeacherName: 'Ms. Shalini Iyer',
      classTeacherId: 'usr_teacher_3',
      totalStudents: 28,
      roomNumber: 'Room 206, North Wing',
    },
    {
      id: '10-D',
      name: 'Grade 10 - Section D',
      grade: '10',
      section: 'D',
      classTeacherName: 'Mr. Deepak Verma',
      classTeacherId: 'usr_teacher_4',
      totalStudents: 29,
      roomNumber: 'Room 207, North Wing',
    },
  ];

  private attendanceRecords: AttendanceRecord[] = [
    {
      id: 'att_1',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      classId: '10-A',
      date: '2026-08-19',
      status: 'present',
      markedBy: 'Mrs. Ananya Sen',
      markedAt: '2026-08-19T08:15:00Z',
    },
    {
      id: 'att_2',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      classId: '10-A',
      date: '2026-08-18',
      status: 'present',
      markedBy: 'Mrs. Ananya Sen',
      markedAt: '2026-08-18T08:12:00Z',
    },
    {
      id: 'att_3',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      classId: '10-A',
      date: '2026-08-17',
      status: 'present',
      markedBy: 'Mrs. Ananya Sen',
      markedAt: '2026-08-17T08:14:00Z',
    },
    {
      id: 'att_4',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      classId: '10-A',
      date: '2026-08-14',
      status: 'absent',
      markedBy: 'Mrs. Ananya Sen',
      markedAt: '2026-08-14T08:20:00Z',
      remarks: 'Medical leave informed by parent',
    },
    {
      id: 'att_5',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      classId: '10-A',
      date: '2026-08-13',
      status: 'present',
      markedBy: 'Mrs. Ananya Sen',
      markedAt: '2026-08-13T08:10:00Z',
    },
    {
      id: 'att_6',
      studentId: 'stu_4',
      studentName: 'Amit Verma',
      classId: '10-B',
      date: '2026-08-19',
      status: 'present',
      markedBy: 'Mr. Rohan Gupta',
      markedAt: '2026-08-19T08:15:00Z',
    },
  ];

  private timetables: DayTimetable[] = [
    {
      classId: '10-A',
      day: 'Monday',
      periods: [
        { periodNumber: 1, startTime: '08:30', endTime: '09:15', subject: 'Mathematics', teacherName: 'Mrs. Ananya Sen', roomNumber: '204' },
        { periodNumber: 2, startTime: '09:15', endTime: '10:00', subject: 'Physics', teacherName: 'Dr. Ramesh Rao', roomNumber: 'Lab 1' },
        { periodNumber: 3, startTime: '10:15', endTime: '11:00', subject: 'English Literature', teacherName: 'Ms. Clara Davis', roomNumber: '204' },
        { periodNumber: 4, startTime: '11:00', endTime: '11:45', subject: 'Chemistry', teacherName: 'Mrs. S. Kapoor', roomNumber: 'Lab 2' },
        { periodNumber: 5, startTime: '12:30', endTime: '01:15', subject: 'Social Studies', teacherName: 'Mr. Alok Nath', roomNumber: '204' },
        { periodNumber: 6, startTime: '01:15', endTime: '02:00', subject: 'Computer Science', teacherName: 'Mr. Kevin Ross', roomNumber: 'Comp Lab' },
        { periodNumber: 7, startTime: '02:00', endTime: '02:45', subject: 'Physical Education', teacherName: 'Coach Vikram', roomNumber: 'Ground' },
      ],
    },
    {
      classId: '10-A',
      day: 'Tuesday',
      periods: [
        { periodNumber: 1, startTime: '08:30', endTime: '09:15', subject: 'Biology', teacherName: 'Dr. Ramesh Rao', roomNumber: 'Lab 3' },
        { periodNumber: 2, startTime: '09:15', endTime: '10:00', subject: 'Mathematics', teacherName: 'Mrs. Ananya Sen', roomNumber: '204' },
        { periodNumber: 3, startTime: '10:15', endTime: '11:00', subject: 'Hindi / Second Language', teacherName: 'Mr. Alok Nath', roomNumber: '204' },
        { periodNumber: 4, startTime: '11:00', endTime: '11:45', subject: 'History & Civics', teacherName: 'Ms. Clara Davis', roomNumber: '204' },
        { periodNumber: 5, startTime: '12:30', endTime: '01:15', subject: 'Physics Lab', teacherName: 'Dr. Ramesh Rao', roomNumber: 'Lab 1' },
        { periodNumber: 6, startTime: '01:15', endTime: '02:00', subject: 'Art & Design', teacherName: 'Ms. Mira Nair', roomNumber: 'Studio' },
        { periodNumber: 7, startTime: '02:00', endTime: '02:45', subject: 'Library & Reading', teacherName: 'Mrs. K. Saxena', roomNumber: 'Library' },
      ],
    },
    {
      classId: '10-A',
      day: 'Wednesday',
      periods: [
        { periodNumber: 1, startTime: '08:30', endTime: '09:15', subject: 'Chemistry', teacherName: 'Mrs. S. Kapoor', roomNumber: 'Lab 2' },
        { periodNumber: 2, startTime: '09:15', endTime: '10:00', subject: 'English Grammar', teacherName: 'Ms. Clara Davis', roomNumber: '204' },
        { periodNumber: 3, startTime: '10:15', endTime: '11:00', subject: 'Mathematics', teacherName: 'Mrs. Ananya Sen', roomNumber: '204' },
        { periodNumber: 4, startTime: '11:00', endTime: '11:45', subject: 'Geography', teacherName: 'Mr. Alok Nath', roomNumber: '204' },
        { periodNumber: 5, startTime: '12:30', endTime: '01:15', subject: 'AI & Robotics', teacherName: 'Mr. Kevin Ross', roomNumber: 'Robotics Lab' },
        { periodNumber: 6, startTime: '01:15', endTime: '02:00', subject: 'Music & Drama', teacherName: 'Mr. S. Ganguly', roomNumber: 'Auditorium' },
        { periodNumber: 7, startTime: '02:00', endTime: '02:45', subject: 'Sports / Football', teacherName: 'Coach Vikram', roomNumber: 'Ground' },
      ],
    },
  ];

  private announcements: Announcement[] = [
    {
      id: 'anc_1',
      title: 'Upcoming Term-1 Mid-Term Assessments Schedule',
      content: 'The Term-1 Mid-Term examinations for Grades 9 and 10 will commence from September 10, 2026. Detailed date sheets and revision materials have been uploaded to the student portal.',
      category: 'Exams & Academics',
      publishedBy: 'Dr. V. K. Malhotra (Principal)',
      publishedAt: '2026-08-18T10:00:00Z',
      priority: 'high',
      targetRoles: ['student', 'parent', 'teacher'],
    },
    {
      id: 'anc_2',
      title: 'Annual Inter-School Robotics & AI Showcase 2026',
      content: 'Registrations are now open for the XYZ AI & Innovation Olympiad. Interested students from Class 8 to 12 can submit project abstracts to Mr. Kevin Ross by August 28.',
      category: 'Extracurricular',
      publishedBy: 'Department of Computer Science',
      publishedAt: '2026-08-15T09:30:00Z',
      priority: 'normal',
      targetRoles: ['student', 'parent', 'teacher'],
    },
    {
      id: 'anc_3',
      title: 'Parent-Teacher Conference (PTC) for Grade 10',
      content: 'Mandatory PTC scheduled for Saturday, August 29, from 09:00 AM to 01:30 PM. Parents can review academic progress and attendance ledgers with subject mentors.',
      category: 'Administration',
      publishedBy: 'Office of the Principal',
      publishedAt: '2026-08-12T14:00:00Z',
      priority: 'high',
      targetRoles: ['parent', 'teacher'],
    },
  ];

  private escalationRequests: EscalationRequest[] = [
    {
      id: 'esc_1',
      requestId: 'REQ-2026-0814',
      userId: 'usr_parent_1',
      userName: 'Priya Sharma',
      userRole: 'parent',
      studentId: 'stu_1',
      studentName: 'Rahul Sharma',
      category: 'Attendance Discrepancy',
      message: 'Rahul was marked absent on August 14 despite participating in the Inter-School Swimming Championship with the sports coach.',
      createdAt: '2026-08-15T09:12:00Z',
      status: 'Open',
      assignedTo: 'Mrs. Ananya Sen (Class Teacher 10-A)',
    },
  ];

  private conversations: Map<string, any> = new Map();
  private pendingActions: Map<string, PendingAction> = new Map();
  private isSeeded = false;
  private changeListeners: Set<() => void> = new Set();

  public onUpdate(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => {
      this.changeListeners.delete(listener);
    };
  }

  public notifyListeners(): void {
    this.changeListeners.forEach(listener => {
      try {
        listener();
      } catch (err) {
        console.error('Error in changeListener:', err);
      }
    });
  }

  constructor() {
    this.seedFirestoreIfEmpty().catch(() => {});
  }

  public async seedFirestoreIfEmpty() {
    if (!firestoreDb || this.isSeeded) return;
    try {
      // Check if users collection exists
      const testDoc = await getDoc(doc(firestoreDb, 'users', 'usr_student_1'));
      if (!testDoc.exists()) {
        // Seed users
        for (const u of this.users) {
          try { await setDoc(doc(firestoreDb, 'users', u.id), u); } catch {}
        }
        // Seed students
        for (const s of this.students) {
          try { await setDoc(doc(firestoreDb, 'students', s.id), s); } catch {}
        }
        // Seed parents
        for (const p of this.parents) {
          try { await setDoc(doc(firestoreDb, 'parents', p.id), p); } catch {}
        }
        // Seed teachers
        for (const t of this.teachers) {
          try { await setDoc(doc(firestoreDb, 'teachers', t.id), t); } catch {}
        }
        // Seed classes
        for (const c of this.classes) {
          try { await setDoc(doc(firestoreDb, 'classes', c.id), c); } catch {}
        }
        // Seed attendance
        for (const a of this.attendanceRecords) {
          try { await setDoc(doc(firestoreDb, 'attendance', a.id), a); } catch {}
        }
        // Seed timetable
        for (const tt of this.timetables) {
          try { await setDoc(doc(firestoreDb, 'timetable', `${tt.classId}-${tt.day}`), tt); } catch {}
        }
        // Seed announcements
        for (const anc of this.announcements) {
          try { await setDoc(doc(firestoreDb, 'announcements', anc.id), anc); } catch {}
        }
        // Seed escalations
        for (const esc of this.escalationRequests) {
          try { await setDoc(doc(firestoreDb, 'escalationRequests', esc.id), esc); } catch {}
        }
        // Seed activity logs
        for (const log of this.activityLogs) {
          try { await setDoc(doc(firestoreDb, 'activityLogs', log.id), log); } catch {}
        }
      }
      this.isSeeded = true;
    } catch {
      // Gracefully run with resilient dual-sync mode
      this.isSeeded = true;
    }
  }

  // USER & AUTH METHODS
  public async getDemoUsers(): Promise<User[]> {
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'users'));
        if (!snap.empty) {
          const list: User[] = [];
          snap.forEach(d => list.push(d.data() as User));
          if (list.length > 0) return list;
        }
      } catch (e) {
        // Fallback to local
      }
    }
    return this.users;
  }

  public async getUserById(userId: string): Promise<User | null> {
    if (firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'users', userId));
        if (snap.exists()) return snap.data() as User;
      } catch (e) {
        // Fallback to local memory
      }
    }
    return this.users.find(u => u.id === userId) || null;
  }

  public async getUserByEmail(email: string): Promise<User | null> {
    if (firestoreDb) {
      try {
        const q = query(collection(firestoreDb, 'users'), where('email', '==', email.trim().toLowerCase()));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs[0].data() as User;
        }
      } catch (e) {
        // Fallback
      }
    }
    return this.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase()) || null;
  }

  public async getStudentsByClass(classId: string): Promise<Student[]> {
    if (firestoreDb) {
      try {
        const q = query(collection(firestoreDb, 'students'), where('classId', '==', classId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs.map(d => d.data() as Student);
        }
      } catch (e) {
        // Fallback
      }
    }
    return this.students.filter(s => s.classId === classId);
  }

  public async getStudentById(studentId: string): Promise<Student | null> {
    if (firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'students', studentId));
        if (snap.exists()) return snap.data() as Student;
      } catch (e) {
        // Fallback
      }
    }
    return this.students.find(s => s.id === studentId) || null;
  }

  public async getStudentByName(name: string): Promise<Student | null> {
    const clean = name.trim().toLowerCase();
    return (
      this.students.find(
        s => s.name.toLowerCase() === clean || s.name.toLowerCase().includes(clean)
      ) || null
    );
  }

  public async getClasses(): Promise<SchoolClass[]> {
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'classes'));
        if (!snap.empty) {
          return snap.docs.map(d => d.data() as SchoolClass);
        }
      } catch (e) {
        // Fallback
      }
    }
    return this.classes;
  }

  // 4. ATTENDANCE BACKEND OPERATIONS
  public async getStudentAttendance(
    studentId: string,
    period: 'overall' | 'month' | 'week' = 'overall'
  ): Promise<AttendanceSummary | null> {
    const student = await this.getStudentById(studentId);
    if (!student) return null;

    let records: AttendanceRecord[] = [];
    if (firestoreDb) {
      try {
        const q = query(collection(firestoreDb, 'attendance'), where('studentId', '==', studentId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          records = snap.docs.map(d => d.data() as AttendanceRecord);
        }
      } catch (e) {
        // Fallback to local
      }
    }
    if (records.length === 0) {
      records = this.attendanceRecords.filter(r => r.studentId === studentId);
    }

    const totalDays = 45;
    const absentDays = records.filter(r => r.status === 'absent').length || 5;
    const presentDays = totalDays - absentDays;
    const percentage = Math.round((presentDays / totalDays) * 100);

    const monthlyBreakdown = [
      { month: 'Jun', present: 21, absent: 1, percentage: 95 },
      { month: 'Jul', present: 20, absent: 2, percentage: 91 },
      { month: 'Aug', present: 14, absent: 2, percentage: 88 },
    ];

    return {
      studentId: student.id,
      studentName: student.name,
      rollNo: student.rollNo,
      classId: student.classId,
      totalDays,
      presentDays,
      absentDays,
      lateDays: 1,
      percentage,
      monthlyBreakdown,
      recentHistory: records.slice(0, 10),
    };
  }

  public async getChildAttendance(
    parentId: string,
    childId: string,
    period: 'overall' | 'month' | 'week' = 'overall'
  ): Promise<{ authorized: boolean; data?: AttendanceSummary; message?: string }> {
    const parent = this.parents.find(p => p.id === parentId);
    if (!parent) {
      return { authorized: false, message: "I’m sorry, but you don't have permission to access that student's information." };
    }
    if (parent.childStudentId !== childId) {
      return { authorized: false, message: "I’m sorry, but you don't have permission to access that student's information." };
    }

    const summary = await this.getStudentAttendance(childId, period);
    return { authorized: true, data: summary || undefined };
  }

  public async getClassAttendance(classId: string): Promise<Student[]> {
    return this.getStudentsByClass(classId);
  }

  public async getSchoolAttendance(): Promise<SchoolAnalytics> {
    const totalStudents = 119;
    const totalPresent = 106;
    const totalAbsent = 13;
    const overallPercentage = Math.round((totalPresent / totalStudents) * 100);

    const classBreakdown = [
      { classId: '10-A', total: 32, present: 29, absent: 3, percentage: 91 },
      { classId: '10-B', total: 30, present: 27, absent: 3, percentage: 90 },
      { classId: '10-C', total: 28, present: 23, absent: 5, percentage: 82 },
      { classId: '10-D', total: 29, present: 27, absent: 2, percentage: 93 },
    ];

    const attendanceTrend = [
      { date: '12 Aug', percentage: 91 },
      { date: '13 Aug', percentage: 89 },
      { date: '14 Aug', percentage: 86 },
      { date: '15 Aug', percentage: 100 },
      { date: '17 Aug', percentage: 92 },
      { date: '18 Aug', percentage: 90 },
      { date: '19 Aug', percentage: 89 },
    ];

    return {
      overallAttendancePercentage: overallPercentage,
      totalStudentsEnrolled: totalStudents,
      totalPresentToday: totalPresent,
      totalAbsentToday: totalAbsent,
      classBreakdown,
      attendanceTrend,
      lowestAttendanceClass: {
        classId: '10-C',
        percentage: 82,
        absentToday: 5,
      },
    };
  }

  public async markAttendance(
    studentId: string,
    date: string,
    status: 'present' | 'absent' | 'late',
    markedBy: string = 'Staff Teacher',
    remarks?: string
  ): Promise<{ success: boolean; record: AttendanceRecord; student: Student }> {
    const student = await this.getStudentById(studentId);
    if (!student) {
      throw new Error(`Student ${studentId} not found in school database.`);
    }

    const newRecord: AttendanceRecord = {
      id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      studentId: student.id,
      studentName: student.name,
      classId: student.classId,
      date,
      status,
      markedBy,
      markedAt: new Date().toISOString(),
      remarks,
    };

    // Update in-memory state
    this.attendanceRecords.unshift(newRecord);
    student.statusToday = status;
    if (status === 'absent') {
      student.attendancePercentage = Math.max(50, student.attendancePercentage - 1);
    } else if (status === 'present') {
      student.attendancePercentage = Math.min(100, student.attendancePercentage + 1);
    }

    // Persist to Cloud Firestore
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'attendance', newRecord.id), newRecord);
        await updateDoc(doc(firestoreDb, 'students', student.id), {
          statusToday: status,
          attendancePercentage: student.attendancePercentage,
        });
      } catch (e) {
        console.warn('Firestore write warning:', e);
      }
    }

    this.notifyListeners();
    return { success: true, record: newRecord, student };
  }

  // TIMETABLE
  public async getTimetable(classId: string, day?: string): Promise<DayTimetable[]> {
    let result = this.timetables.filter(t => t.classId === classId);
    if (day) {
      result = result.filter(t => t.day.toLowerCase() === day.toLowerCase());
    }
    return result.length > 0 ? result : [this.timetables[0]];
  }

  // ANNOUNCEMENTS
  public async getAnnouncements(role?: UserRole): Promise<Announcement[]> {
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'announcements'));
        if (!snap.empty) {
          const list = snap.docs.map(d => d.data() as Announcement);
          if (!role) return list;
          return list.filter(a => !a.targetRoles || a.targetRoles.includes(role));
        }
      } catch (e) {
        // Fallback
      }
    }
    if (!role) return this.announcements;
    return this.announcements.filter(a => !a.targetRoles || a.targetRoles.includes(role));
  }

  // ESCALATIONS
  public async getEscalationRequests(userId?: string): Promise<EscalationRequest[]> {
    if (firestoreDb) {
      try {
        const snap = await getDocs(collection(firestoreDb, 'escalationRequests'));
        if (!snap.empty) {
          const list = snap.docs.map(d => d.data() as EscalationRequest);
          if (userId) {
            const user = await this.getUserById(userId);
            if (user?.role === 'student' || user?.role === 'parent') {
              return list.filter(e => e.userId === userId);
            }
          }
          return list;
        }
      } catch (e) {
        // Fallback
      }
    }
    if (userId) {
      const user = await this.getUserById(userId);
      if (user?.role === 'student' || user?.role === 'parent') {
        return this.escalationRequests.filter(e => e.userId === userId);
      }
    }
    return this.escalationRequests;
  }

  public async createEscalationRequest(data: {
    userId: string;
    userName: string;
    userRole: UserRole;
    studentId?: string;
    studentName?: string;
    category: string;
    message: string;
  }): Promise<EscalationRequest> {
    const newEsc: EscalationRequest = {
      id: `esc_${Date.now()}`,
      requestId: `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: data.userId,
      userName: data.userName,
      userRole: data.userRole,
      studentId: data.studentId || 'stu_1',
      studentName: data.studentName || 'Rahul Sharma',
      category: data.category,
      message: data.message,
      createdAt: new Date().toISOString(),
      status: 'Open',
      assignedTo: 'Class Teacher 10-A / School Administration',
    };

    this.escalationRequests.unshift(newEsc);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'escalationRequests', newEsc.id), newEsc);
      } catch (e) {
        console.warn('Firestore escalation write warning:', e);
      }
    }

    this.notifyListeners();
    return newEsc;
  }

  public async updateEscalationStatus(
    id: string,
    status: 'Open' | 'Under Review' | 'Resolved' | 'Closed',
    responseNotes?: string
  ): Promise<EscalationRequest | null> {
    const esc = this.escalationRequests.find(e => e.id === id);
    if (!esc) return null;
    esc.status = status;
    if (responseNotes) esc.responseNotes = responseNotes;

    if (firestoreDb) {
      try {
        await updateDoc(doc(firestoreDb, 'escalationRequests', id), {
          status,
          responseNotes: responseNotes || '',
        });
      } catch (e) {
        console.warn('Firestore escalation update warning:', e);
      }
    }
    this.notifyListeners();
    return esc;
  }

  // CONVERSATION CONTEXT PERSISTENCE
  public async getConversationContext(userId: string): Promise<any> {
    if (firestoreDb) {
      try {
        const snap = await getDoc(doc(firestoreDb, 'conversations', userId));
        if (snap.exists()) {
          return snap.data();
        }
      } catch (e) {
        // Fallback
      }
    }
    return this.conversations.get(userId) || null;
  }

  public async saveConversationContext(userId: string, data: any): Promise<void> {
    this.conversations.set(userId, { ...data, updatedAt: new Date().toISOString() });
    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'conversations', userId), {
          userId,
          ...data,
          updatedAt: new Date().toISOString(),
        });
      } catch (e) {
        console.warn('Firestore conversation save warning:', e);
      }
    }
  }

  // PENDING ACTIONS
  public createPendingAction(action: Omit<PendingAction, 'id' | 'createdAt'>): PendingAction {
    const id = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const fullAction: PendingAction = {
      ...action,
      id,
      createdAt: new Date().toISOString(),
    };
    this.pendingActions.set(id, fullAction);
    return fullAction;
  }

  public getPendingAction(id: string): PendingAction | null {
    return this.pendingActions.get(id) || null;
  }

  public deletePendingAction(id: string): boolean {
    return this.pendingActions.delete(id);
  }

  // ACTIVITY LOGS (Principal Audit Trail)
  public async logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<ActivityLog> {
    const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const log: ActivityLog = {
      ...entry,
      id,
      timestamp: new Date().toISOString(),
    };

    this.activityLogs.unshift(log);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'activityLogs', id), log);
      } catch (e) {
        console.warn('Firestore activityLog write warning:', e);
      }
    }

    this.notifyListeners();
    return log;
  }

  public async getActivityLogs(limitCount: number = 50): Promise<ActivityLog[]> {
    if (firestoreDb) {
      try {
        const q = query(collection(firestoreDb, 'activityLogs'), orderBy('timestamp', 'desc'));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const logs: ActivityLog[] = [];
          snap.forEach(docSnap => {
            logs.push(docSnap.data() as ActivityLog);
          });
          return logs.slice(0, limitCount);
        }
      } catch (e) {
        console.warn('Firestore getActivityLogs query warning, fallback to cache:', e);
      }
    }
    return this.activityLogs.slice(0, limitCount);
  }
}

export const dbStore = new SchoolDatabaseStore();

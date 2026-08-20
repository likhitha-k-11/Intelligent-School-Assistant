import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import {
  subscribeToClassAttendance,
  getTimetable,
  getEscalationRequests,
  markAttendance,
  updateEscalationStatus,
  getStudents,
} from '../../services/dbOperations';
import { Student, DayTimetable, EscalationRequest } from '../../types';
import {
  Users,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Clock,
  Send,
  AlertCircle,
  Radio,
} from 'lucide-react';

interface TeacherDashboardProps {
  onOpenPrompt: (prompt: string) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onOpenPrompt }) => {
  const { currentUser, refreshDataTrigger, triggerRefresh } = useAuth();
  const [selectedClass, setSelectedClass] = useState<string>('10-A');
  const [students, setStudents] = useState<Student[]>([]);
  const [timetable, setTimetable] = useState<DayTimetable | null>(null);
  const [escalations, setEscalations] = useState<EscalationRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [markStatusMsg, setMarkStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);

    // Initial timetable & escalations fetch
    Promise.all([
      getTimetable(currentUser, selectedClass, 'Monday'),
      getEscalationRequests(currentUser),
    ])
      .then(([ttRes, escRes]) => {
        if (ttRes.success && ttRes.data) {
          const ttData = ttRes.data;
          setTimetable(Array.isArray(ttData) ? ttData[0] : ttData);
        }
        if (escRes.success && escRes.data) {
          setEscalations(escRes.data);
        }
      })
      .catch(err => console.error('Failed to load ancillary teacher data:', err));

    // Attach real-time listener for class roster and attendance status
    const unsubscribe = subscribeToClassAttendance(
      currentUser,
      selectedClass,
      (liveStudents) => {
        setStudents(liveStudents);
        setLoading(false);
      },
      (err) => {
        console.warn('Real-time class attendance listener notice:', err);
        getStudents(currentUser, selectedClass)
          .then(res => {
            if (res.success && res.data) {
              setStudents(res.data);
            }
            setLoading(false);
          })
          .catch(() => setLoading(false));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentUser, selectedClass, refreshDataTrigger]);

  const handleQuickMark = async (studentId: string, status: 'present' | 'absent' | 'late') => {
    if (!currentUser) return;
    try {
      await markAttendance(
        currentUser,
        studentId,
        new Date().toISOString().split('T')[0],
        status
      );
      setMarkStatusMsg(`Updated attendance for student #${studentId}`);
      triggerRefresh();
      setTimeout(() => setMarkStatusMsg(null), 2500);
    } catch (err) {
      console.error('Failed to mark attendance:', err);
    }
  };

  const handleResolveEscalation = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateEscalationStatus(
        currentUser,
        id,
        'Resolved',
        'Attendance verified and updated in teacher ledger.'
      );
      triggerRefresh();
    } catch (err) {
      console.error('Failed to resolve escalation:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading teacher register and student records...</span>
        </div>
      </div>
    );
  }

  const presentCount = students.filter(s => s.statusToday === 'present').length;
  const absentCount = students.filter(s => s.statusToday === 'absent').length;

  return (
    <div className="space-y-6">
      {/* Teacher Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={currentUser?.avatar}
            alt={currentUser?.name}
            className="w-16 h-16 rounded-2xl object-cover ring-4 ring-indigo-50"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                Welcome, {currentUser?.name}!
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                Class Teacher (10-A)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Assigned Sections:{' '}
              <span className="font-semibold text-slate-800">
                {(currentUser?.assignedClasses || ['10-A', '10-B']).join(', ')}
              </span>{' '}
              • Department: Mathematics
            </p>
          </div>
        </div>

        {/* AI Quick Attendance Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenPrompt('Mark Rahul Sharma absent today')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-200" />
            <span>AI Action: "Mark Rahul Sharma absent"</span>
          </button>
        </div>
      </div>

      {markStatusMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{markStatusMsg}</span>
        </div>
      )}

      {/* Class Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Class Roster</span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">{students.length}</h3>
            <p className="text-xs text-slate-500 mt-1">Enrolled in Section {selectedClass}</p>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Present Today</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-emerald-600">{presentCount}</h3>
            <p className="text-xs text-slate-500 mt-1">
              {Math.round((presentCount / (students.length || 1)) * 100)}% attendance rate today
            </p>
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Absent Today</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-rose-600">{absentCount}</h3>
            <p className="text-xs text-slate-500 mt-1">Students marked absent in ledger</p>
          </div>
        </div>

        {/* Pending Escalations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Escalation Tickets</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">
              {escalations.filter(e => e.status === 'Open' || e.status === 'Under Review').length}
            </h3>
            <p className="text-xs text-slate-500 mt-1">Tickets awaiting response</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Student Attendance Register & Escalations Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Class Attendance Register */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Class {selectedClass} Register</h3>
              <p className="text-xs text-slate-500">Live roster with 1-click status updating</p>
            </div>

            {/* Section Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {['10-A', '10-B'].map(cls => (
                <button
                  key={cls}
                  onClick={() => setSelectedClass(cls)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                    selectedClass === cls
                      ? 'bg-white text-indigo-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2 overflow-y-auto max-h-[420px] pr-1">
            {students.map(student => {
              const isPresent = student.statusToday === 'present';
              const isAbsent = student.statusToday === 'absent';

              return (
                <div
                  key={student.id}
                  className="p-3 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-200/70 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={student.avatar}
                      alt={student.name}
                      className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{student.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">Roll: {student.rollNo}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Term Rate:{' '}
                        <strong
                          className={
                            student.attendancePercentage >= 90
                              ? 'text-emerald-600'
                              : student.attendancePercentage >= 75
                              ? 'text-amber-600'
                              : 'text-rose-600'
                          }
                        >
                          {student.attendancePercentage}%
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Quick Attendance Buttons */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleQuickMark(student.id, 'present')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                        isPresent
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      Present
                    </button>
                    <button
                      onClick={() => handleQuickMark(student.id, 'absent')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                        isAbsent
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      Absent
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Escalations & Quick Assistant Invocations */}
        <div className="lg:col-span-5 space-y-6">
          {/* Escalations Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900">Parent Escalations</h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                Review Required
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {escalations.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No open escalations at this time.</p>
              ) : (
                escalations.slice(0, 3).map(esc => (
                  <div
                    key={esc.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                        {esc.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(esc.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {esc.studentName}{' '}
                        <span className="text-[11px] font-normal text-slate-500">
                          (From: {esc.userName})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                        "{esc.message}"
                      </p>
                    </div>

                    {esc.status !== 'Resolved' ? (
                      <div className="pt-2 flex items-center justify-end">
                        <button
                          onClick={() => handleResolveEscalation(esc.id)}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition-colors"
                        >
                          Verify & Resolve
                        </button>
                      </div>
                    ) : (
                      <div className="text-[10px] text-emerald-600 font-semibold">
                        ✓ Resolved in ledger
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* AI Teacher Assistant Triggers */}
          <div className="bg-[#0F172A] text-white rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Teacher AI Action Triggers
              </h4>
            </div>
            <p className="text-xs text-slate-300">
              Trigger conversational actions with automated confirmation cards:
            </p>
            <div className="space-y-1.5">
              <button
                onClick={() => onOpenPrompt('Mark Rahul Sharma absent today')}
                className="w-full text-left p-2 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-xs text-slate-200 border border-slate-700 transition-colors flex items-center justify-between"
              >
                <span>"Mark Rahul Sharma absent today"</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              </button>
              <button
                onClick={() => onOpenPrompt('Show roster for Class 10-A')}
                className="w-full text-left p-2 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-xs text-slate-200 border border-slate-700 transition-colors flex items-center justify-between"
              >
                <span>"Show roster for Class 10-A"</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

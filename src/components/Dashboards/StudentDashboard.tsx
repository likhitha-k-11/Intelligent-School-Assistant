import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import {
  getTimetable,
  getAnnouncements,
  getStudentById,
  subscribeToStudentAttendance,
  getStudentAttendance,
} from '../../services/dbOperations';
import { AttendanceSummary, DayTimetable, Announcement, Student } from '../../types';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Megaphone,
  Sparkles,
  ArrowRight,
  Award,
  Radio,
} from 'lucide-react';

export const StudentDashboard: React.FC<{ onOpenPrompt: (prompt: string) => void }> = ({ onOpenPrompt }) => {
  const { currentUser, refreshDataTrigger } = useAuth();
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [timetable, setTimetable] = useState<DayTimetable | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [studentProfile, setStudentProfile] = useState<Student | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentUser?.studentId) return;
    const studentId = currentUser.studentId;
    setLoading(true);

    // Initial timetable, announcements, and profile fetch
    Promise.all([
      getTimetable(currentUser, '10-A'),
      getAnnouncements(currentUser),
      getStudentById(currentUser, studentId),
    ])
      .then(([ttRes, annRes, stuRes]) => {
        if (ttRes.success && ttRes.data) {
          const ttData = ttRes.data;
          if (Array.isArray(ttData)) {
            const dayIdx = new Date().getDay();
            const days = ['Monday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Monday'];
            const today = days[dayIdx];
            const matched = ttData.find(d => d.day === today) || ttData[0];
            setTimetable(matched);
          } else {
            setTimetable(ttData);
          }
        }
        if (annRes.success && annRes.data) {
          setAnnouncements(annRes.data.slice(0, 3));
        }
        if (stuRes.success && stuRes.data) {
          setStudentProfile(stuRes.data);
        }
      })
      .catch(err => console.error('Failed to load ancillary student data:', err));

    // Real-time student attendance listener
    const unsubscribe = subscribeToStudentAttendance(
      currentUser,
      studentId,
      (liveSummary) => {
        setSummary(liveSummary);
        setLoading(false);
      },
      (err) => {
        console.warn('Real-time student attendance notice:', err);
        getStudentAttendance(currentUser, studentId, 'overall')
          .then(res => {
            if (res.success && res.data) {
              setSummary(res.data);
            }
            setLoading(false);
          })
          .catch(() => setLoading(false));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentUser, refreshDataTrigger]);

  if (loading || !summary) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading student profile and attendance records...</span>
        </div>
      </div>
    );
  }

  const attendanceColor =
    summary.percentage >= 90
      ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
      : summary.percentage >= 75
      ? 'text-amber-600 bg-amber-50 border-amber-200'
      : 'text-rose-600 bg-rose-50 border-rose-200';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={studentProfile?.avatar || currentUser?.avatar}
            alt={currentUser?.name}
            className="w-16 h-16 rounded-2xl object-cover ring-4 ring-indigo-50"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                Welcome back, {studentProfile?.name || currentUser?.name}!
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Roll No: {studentProfile?.rollNo || 14}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Class 10-A • Class Teacher: <span className="text-slate-800 font-semibold">Mrs. Ananya Sen</span> • Room 302
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenPrompt('What is my attendance?')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-200" />
            <span>Ask AI: "What is my attendance?"</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance Percentage */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Attendance Rate</span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-slate-900">{summary.percentage}%</h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${attendanceColor}`}>
              {summary.percentage >= 90 ? 'Excellent' : 'Average'}
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                summary.percentage >= 90 ? 'bg-emerald-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${Math.min(100, summary.percentage)}%` }}
            ></div>
          </div>
        </div>

        {/* Present Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Present Days</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">{summary.presentDays}</h3>
            <p className="text-xs text-slate-500 mt-1">out of {summary.totalDays} academic sessions</p>
          </div>
        </div>

        {/* Absent Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Absent Days</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-rose-600">{summary.absentDays}</h3>
            <p className="text-xs text-slate-500 mt-1">
              {summary.monthBreakdown?.currentMonth.absent || 2} recorded this month
            </p>
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Today's Schedule</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">{timetable?.periods.length || 7}</h3>
            <p className="text-xs text-slate-500 mt-1">Periods scheduled today ({timetable?.day})</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Timetable & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Periods */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Today's Class Timetable</h3>
              <p className="text-xs text-slate-500">{timetable?.day} • Section 10-A Schedule</p>
            </div>
            <button
              onClick={() => onOpenPrompt('What is my timetable today?')}
              className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Ask AI details</span>
            </button>
          </div>

          <div className="mt-4 space-y-2.5 overflow-y-auto max-h-96 pr-1">
            {timetable?.periods.map(p => (
              <div
                key={p.periodNumber}
                className="p-3 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200/80 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                    P{p.periodNumber}
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{p.subject}</h4>
                    <p className="text-[11px] text-slate-500">
                      {p.teacherName} • {p.roomNumber}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-semibold text-slate-700">
                    {p.startTime} - {p.endTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Announcements & AI Quick Action Cards */}
        <div className="lg:col-span-5 space-y-6">
          {/* Announcements Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Official Notices</h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                Active
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {announcements.map(ann => (
                <div key={ann.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                      {ann.category}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(ann.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 leading-snug">{ann.title}</h4>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {ann.content}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick AI Prompts */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-300" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                Interactive AI School Prompts
              </h4>
            </div>
            <p className="text-xs text-slate-300">
              Ask your assistant any question about your classes and records:
            </p>
            <div className="space-y-1.5">
              <button
                onClick={() => onOpenPrompt('What is my attendance?')}
                className="w-full text-left p-2 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-xs text-slate-200 border border-slate-700 transition-colors flex items-center justify-between"
              >
                <span>"What is my attendance?"</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              </button>
              <button
                onClick={() => onOpenPrompt('How many days was I absent this month?')}
                className="w-full text-left p-2 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-xs text-slate-200 border border-slate-700 transition-colors flex items-center justify-between"
              >
                <span>"How many days was I absent this month?"</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              </button>
              <button
                onClick={() => onOpenPrompt('What is my timetable today?')}
                className="w-full text-left p-2 bg-slate-800/80 hover:bg-slate-700 rounded-xl text-xs text-slate-200 border border-slate-700 transition-colors flex items-center justify-between"
              >
                <span>"What is my timetable today?"</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import {
  subscribeToClassAttendance,
  subscribeToStudentAttendance,
  getStudentAttendance,
  getStudents,
  markAttendance,
} from '../../services/dbOperations';
import { AttendanceSummary, Student } from '../../types';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  Search,
  Users,
  Award,
  Radio,
} from 'lucide-react';

export const AttendanceView: React.FC = () => {
  const { currentUser, refreshDataTrigger, triggerRefresh } = useAuth();
  const [selectedClass, setSelectedClass] = useState<string>('10-A');
  const [students, setStudents] = useState<Student[]>([]);
  const [mySummary, setMySummary] = useState<AttendanceSummary | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);

    let unsubscribe = () => {};

    if (currentUser.role === 'student' || currentUser.role === 'parent') {
      const targetStudentId = currentUser.studentId || 'stu_1';
      unsubscribe = subscribeToStudentAttendance(
        currentUser,
        targetStudentId,
        (liveSummary) => {
          setMySummary(liveSummary);
          setLoading(false);
        },
        () => {
          getStudentAttendance(currentUser, targetStudentId, 'overall')
            .then(res => {
              if (res.success && res.data) {
                setMySummary(res.data);
              }
              setLoading(false);
            })
            .catch(() => setLoading(false));
        }
      );
    } else {
      unsubscribe = subscribeToClassAttendance(
        currentUser,
        selectedClass,
        (liveStudents) => {
          setStudents(liveStudents);
          setLoading(false);
        },
        () => {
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
    }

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
      triggerRefresh();
    } catch (err) {
      console.error('Mark attendance failed:', err);
    }
  };

  const isTeacherOrAdmin = currentUser?.role === 'teacher' || currentUser?.role === 'principal';

  const filteredStudents = students.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.rollNo.toString().includes(searchTerm);
    const matchesFilter =
      statusFilter === 'all' || s.statusToday.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      {/* Attendance Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Attendance Central Ledger</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isTeacherOrAdmin
              ? 'Institution-wide student attendance tracking and real-time ledger marking'
              : `Comprehensive attendance records for ${mySummary?.studentName || 'Student'}`}
          </p>
        </div>

        {isTeacherOrAdmin && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Select Section:</span>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {['10-A', '10-B', '10-C', '10-D'].map(cls => (
                <button
                  key={cls}
                  onClick={() => setSelectedClass(cls)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    selectedClass === cls
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* If Student or Parent: Show Detailed Ward Breakdown */}
      {!isTeacherOrAdmin && mySummary && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Summary Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Summary Statistics</h3>
            <div className="flex items-center justify-between p-4 bg-indigo-50/60 rounded-xl border border-indigo-100">
              <div>
                <span className="text-xs text-slate-500 font-bold block">Overall Rate</span>
                <span className="text-3xl font-black text-indigo-700">{mySummary.percentage}%</span>
              </div>
              <Award className="w-8 h-8 text-indigo-500" />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Present Sessions</span>
                <strong className="text-emerald-700 font-bold">{mySummary.presentDays} days</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Absent Sessions</span>
                <strong className="text-rose-700 font-bold">{mySummary.absentDays} days</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Total Working Days</span>
                <strong className="text-slate-800 font-bold">{mySummary.totalDays} days</strong>
              </div>
            </div>
          </div>

          {/* Detailed History Table */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Recent Attendance Ledger
            </h3>
            <div className="mt-3 space-y-2 max-h-96 overflow-y-auto">
              {mySummary.recentHistory.map(rec => (
                <div
                  key={rec.id}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] ${
                        rec.status === 'present'
                          ? 'bg-emerald-100 text-emerald-700'
                          : rec.status === 'absent'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {rec.status === 'present' ? 'P' : rec.status === 'absent' ? 'A' : 'L'}
                    </span>
                    <div>
                      <span className="font-bold text-slate-800">
                        {new Date(rec.date).toLocaleDateString(undefined, {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <p className="text-[11px] text-slate-500">{rec.remarks || `Marked by ${rec.markedBy}`}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">Verified</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* If Teacher or Principal: Full Class Table with Filters */}
      {isTeacherOrAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by student name or roll..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-semibold">Filter:</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Records</option>
                <option value="present">Present Only</option>
                <option value="absent">Absent Only</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Roll</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Parent Email</th>
                  <th className="py-3 px-4">Overall %</th>
                  <th className="py-3 px-4">Today Status</th>
                  <th className="py-3 px-4 text-right">Ledger Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map(s => {
                  const isPresent = s.statusToday === 'present';
                  const isAbsent = s.statusToday === 'absent';

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">#{s.rollNo}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={s.avatar}
                            alt={s.name}
                            className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200"
                          />
                          <span className="font-bold text-slate-900">{s.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{s.parentEmail}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-bold ${
                            s.attendancePercentage >= 90
                              ? 'text-emerald-700'
                              : s.attendancePercentage >= 75
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {s.attendancePercentage}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isPresent
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isAbsent
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {s.statusToday}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleQuickMark(s.id, 'present')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                              isPresent
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                          >
                            P
                          </button>
                          <button
                            onClick={() => handleQuickMark(s.id, 'absent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                              isAbsent
                                ? 'bg-rose-600 text-white'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                            }`}
                          >
                            A
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

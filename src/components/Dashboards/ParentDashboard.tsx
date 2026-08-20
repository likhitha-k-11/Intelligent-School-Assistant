import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import {
  getStudentById,
  getEscalationRequests,
  subscribeToChildAttendance,
  getStudentAttendance,
} from '../../services/dbOperations';
import { AttendanceSummary, Student, EscalationRequest } from '../../types';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  HelpCircle,
  Clock,
  Lock,
  Radio,
} from 'lucide-react';

interface ParentDashboardProps {
  onOpenPrompt: (prompt: string) => void;
  onOpenEscalationModal: (prefill?: any) => void;
}

export const ParentDashboard: React.FC<ParentDashboardProps> = ({ onOpenPrompt, onOpenEscalationModal }) => {
  const { currentUser, refreshDataTrigger } = useAuth();
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [child, setChild] = useState<Student | null>(null);
  const [myEscalations, setMyEscalations] = useState<EscalationRequest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentUser?.studentId) return;
    const childId = currentUser.studentId;
    setLoading(true);

    // Initial child details & escalations
    Promise.all([
      getStudentById(currentUser, childId),
      getEscalationRequests(currentUser),
    ])
      .then(([childRes, escRes]) => {
        if (childRes.success && childRes.data) {
          setChild(childRes.data);
        }
        if (escRes.success && escRes.data) {
          setMyEscalations(escRes.data);
        }
      })
      .catch(err => console.error('Failed to load child profile:', err));

    // Attach real-time listener for child attendance
    const unsubscribe = subscribeToChildAttendance(
      currentUser,
      childId,
      (liveSummary) => {
        setSummary(liveSummary);
        setLoading(false);
      },
      (err) => {
        console.warn('Real-time child attendance notice:', err);
        getStudentAttendance(currentUser, childId, 'overall')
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

  if (loading || !summary || !child) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Verifying parent credentials and loading ward records...</span>
        </div>
      </div>
    );
  }

  const thisMonth = summary.monthBreakdown?.currentMonth;
  const lastMonth = summary.monthBreakdown?.lastMonth;

  return (
    <div className="space-y-6">
      {/* Parent Header Card */}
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
                Welcome, {currentUser?.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Parent Portal
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Registered Ward:{' '}
              <span className="text-slate-900 font-bold">{child.name}</span> • Class {child.classId} (Roll No: {child.rollNo})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onOpenPrompt("What is my child's attendance?")}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-200" />
            <span>Ask AI About {child.name}</span>
          </button>

          <button
            onClick={() =>
              onOpenEscalationModal({
                category: 'Attendance Discrepancy',
                message: `Parent request regarding ${child.name}'s attendance status.`,
              })
            }
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-slate-500" />
            <span>Raise Escalation</span>
          </button>
        </div>
      </div>

      {/* Ward Card & Quick Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Percentage */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Overall Attendance</span>
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-slate-900">{summary.percentage}%</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {summary.presentDays}/{summary.totalDays} Days
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full"
              style={{ width: `${summary.percentage}%` }}
            ></div>
          </div>
        </div>

        {/* This Month Absence */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">This Month (August)</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">
              {thisMonth?.absent || 2}{' '}
              <span className="text-sm font-normal text-slate-400">days absent</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Monthly rate: <span className="font-semibold text-slate-800">{thisMonth?.percentage || 88}%</span>
            </p>
          </div>
        </div>

        {/* Last Month Performance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Last Month (July)</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">
              {lastMonth?.percentage || 94}%
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {lastMonth?.present || 21} attended, {lastMonth?.absent || 1} absent
            </p>
          </div>
        </div>

        {/* Open Inquiries / Escalations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Teacher Inquiries</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <HelpCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">{myEscalations.length}</h3>
            <p className="text-xs text-slate-500 mt-1">
              {myEscalations.filter(e => e.status === 'Open').length} pending resolution
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Security Demo Box & Attendance History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Demo Scenarios & Security Check */}
        <div className="lg:col-span-6 space-y-6">
          {/* Security & Authorization Showcase */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Lock className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900">Role-Based Privacy & Authorization</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              As a parent, you are strictly restricted to accessing records of your registered child ({child.name}). Attempting to access unauthorized student records (e.g. Amit Verma) will be securely rejected by the system.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => onOpenPrompt("What is my child's attendance?")}
                className="w-full p-3 bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-100 rounded-xl text-xs font-semibold text-indigo-900 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>1. Ask: "What is my child's attendance?"</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
              </button>

              <button
                onClick={() => onOpenPrompt('What about last month?')}
                className="w-full p-3 bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-100 rounded-xl text-xs font-semibold text-indigo-900 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>2. Context Memory: "What about last month?"</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
              </button>

              <button
                onClick={() => onOpenPrompt('Show me the attendance of Amit')}
                className="w-full p-3 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>3. Test Authorization: "Show me attendance of Amit"</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-rose-200/80 text-rose-900">
                  Denies Access
                </span>
              </button>

              <button
                onClick={() => onOpenPrompt("Rahul's attendance seems incorrect")}
                className="w-full p-3 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>4. Discrepancy: "Rahul's attendance seems incorrect"</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200 text-amber-900">
                  Offers Escalation
                </span>
              </button>
            </div>
          </div>

          {/* Child Profile Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Student Profile Information</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Blood Group</span>
                <span className="font-bold text-slate-800">{child.bloodGroup}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Date of Birth</span>
                <span className="font-bold text-slate-800">{child.dob}</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Class Teacher</span>
                <span className="font-bold text-slate-800">Mrs. Ananya Sen</span>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Emergency Contact</span>
                <span className="font-bold text-slate-800 truncate">{child.emergencyContact}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Attendance Log for Rahul */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Attendance Log for {child.name}</h3>
              <p className="text-xs text-slate-500">Live verified entries from Firestore ledger</p>
            </div>
            <button
              onClick={() => onOpenPrompt('How many days was Rahul absent?')}
              className="text-xs text-indigo-600 font-semibold hover:underline"
            >
              Ask AI Breakdown
            </button>
          </div>

          <div className="mt-4 space-y-2.5 overflow-y-auto max-h-96 pr-1">
            {summary.recentHistory.map(rec => {
              const isPresent = rec.status === 'present';
              const isAbsent = rec.status === 'absent';

              return (
                <div
                  key={rec.id}
                  className="p-3 bg-slate-50 hover:bg-slate-100/60 rounded-xl border border-slate-200/70 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                        isPresent
                          ? 'bg-emerald-100 text-emerald-700'
                          : isAbsent
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {isPresent ? 'P' : isAbsent ? 'A' : 'L'}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          {new Date(rec.date).toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase ${
                            isPresent
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isAbsent
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {rec.remarks || `Marked by ${rec.markedBy}`}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400">
                    {rec.markedAt ? new Date(rec.markedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '08:35 AM'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

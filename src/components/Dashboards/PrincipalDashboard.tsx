import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import { subscribeToSchoolAnalytics, getSchoolAttendance } from '../../services/dbOperations';
import { SchoolAnalytics } from '../../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import {
  ShieldCheck,
  TrendingUp,
  Users,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  School,
  Building,
  CheckCircle2,
  Activity,
  Radio,
} from 'lucide-react';
import { ActivityLogs } from './ActivityLogs';

interface PrincipalDashboardProps {
  onOpenPrompt: (prompt: string) => void;
}

export const PrincipalDashboard: React.FC<PrincipalDashboardProps> = ({ onOpenPrompt }) => {
  const { currentUser, refreshDataTrigger } = useAuth();
  const [analytics, setAnalytics] = useState<SchoolAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'principal') return;

    setLoading(true);
    setError(null);

    // Attach real-time Firestore listener with automatic recalculation and zero-polling
    const unsubscribe = subscribeToSchoolAnalytics(
      currentUser,
      (liveAnalytics) => {
        setAnalytics(liveAnalytics);
        setLoading(false);
      },
      (err) => {
        console.warn('Real-time analytics fallback to direct operation:', err);
        getSchoolAttendance(currentUser)
          .then(res => {
            if (res.success && res.data) {
              setAnalytics(res.data);
            } else {
              setError(res.error || 'Failed to compute school analytics');
            }
            setLoading(false);
          })
          .catch(apiErr => {
            setError(apiErr.message || 'Failed to compute school analytics');
            setLoading(false);
          });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentUser, refreshDataTrigger]);

  if (loading || !analytics) {
    return (
      <div className="flex items-center justify-center h-72">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Synthesizing institution-wide attendance analytics...</span>
        </div>
      </div>
    );
  }

  const lowestSection = analytics.lowestAttendanceClass;

  return (
    <div className="space-y-6">
      {/* Principal Executive Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={currentUser?.avatar}
            alt={currentUser?.name}
            className="w-16 h-16 rounded-2xl object-cover ring-4 ring-purple-50"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">
                Principal Executive Cockpit
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                Administrative Authority
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Firestore Live Sync</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dr. V. K. Malhotra • XYZ International School • Session 2026-2027
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onOpenPrompt("What is today's school attendance?")}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-200" />
            <span>Ask AI: "What is today's attendance?"</span>
          </button>
        </div>
      </div>

      {/* Institutional Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall School Attendance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">School Attendance</span>
            <div className="p-2 bg-purple-50 rounded-xl text-purple-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-3xl font-black text-slate-900">
              {analytics.overallAttendancePercentage}%
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Target &gt; 85%
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-purple-600 h-full rounded-full"
              style={{ width: `${analytics.overallAttendancePercentage}%` }}
            ></div>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Enrolled Present</span>
            <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-900">{analytics.totalPresentToday}</h3>
            <p className="text-xs text-slate-500 mt-1">
              out of {analytics.totalStudentsEnrolled} total enrolled students
            </p>
          </div>
        </div>

        {/* Total Absent */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Absent Today</span>
            <div className="p-2 bg-rose-50 rounded-xl text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-rose-600">{analytics.totalAbsentToday}</h3>
            <p className="text-xs text-slate-500 mt-1">across all 4 sections</p>
          </div>
        </div>

        {/* Lowest Section Flag */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Lowest Section Rate</span>
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-amber-600">
              Class {lowestSection.classId} ({lowestSection.percentage}%)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {lowestSection.absentToday} students absent today
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section Comparison Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Class-wise Attendance Comparison</h3>
              <p className="text-xs text-slate-500">Live attendance percentage across Grade 10 sections</p>
            </div>
            <button
              onClick={() => onOpenPrompt('Which class has the lowest attendance?')}
              className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Ask AI Analysis</span>
            </button>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.classBreakdown}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="classId" tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} unit="%" />
                <Tooltip
                  formatter={(value: any) => [`${value}%`, 'Attendance Rate']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#FFF',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="percentage" fill="#6366F1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7-Day School Trend Line Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7-Day School Attendance Trend</h3>
              <p className="text-xs text-slate-500">Weekly institutional stability</p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full">
              Avg: 88.7%
            </span>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis domain={[70, 100]} tick={{ fill: '#64748B', fontSize: 11 }} unit="%" />
                <Tooltip
                  formatter={(value: any) => [`${value}%`, 'School Attendance']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '12px',
                    color: '#FFF',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="percentage"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#8B5CF6' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive AI Inquiries for Principal */}
      <div className="bg-[#0F172A] text-white rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Executive AI Assistant Commands</h3>
              <p className="text-xs text-slate-400">
                Natural-language institutional query dispatch
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={() => onOpenPrompt("What is today's school attendance?")}
            className="p-3.5 bg-slate-800/80 hover:bg-slate-700/80 rounded-xl border border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <p className="text-xs font-bold text-slate-200">School Attendance</p>
              <p className="text-[11px] text-slate-400 mt-0.5">"What is today's school attendance?"</p>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => onOpenPrompt('Which class has the lowest attendance?')}
            className="p-3.5 bg-slate-800/80 hover:bg-slate-700/80 rounded-xl border border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <p className="text-xs font-bold text-slate-200">Lowest Section Alert</p>
              <p className="text-[11px] text-slate-400 mt-0.5">"Which class has the lowest attendance?"</p>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => onOpenPrompt('Show attendance trends across sections')}
            className="p-3.5 bg-slate-800/80 hover:bg-slate-700/80 rounded-xl border border-slate-700 text-left transition-colors flex items-center justify-between group"
          >
            <div>
              <p className="text-xs font-bold text-slate-200">Trend Synthesis</p>
              <p className="text-[11px] text-slate-400 mt-0.5">"Show attendance trends across sections"</p>
            </div>
            <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Institutional Activity & Audit Logs */}
      <ActivityLogs />
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import { api } from '../../services/api';
import { getActivityLogs, subscribeToActivityLogs } from '../../services/dbOperations';
import { ActivityLog } from '../../types';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Filter,
  Search,
  RefreshCw,
  UserCheck,
  Lock,
  FileText,
  Activity,
  Radio,
} from 'lucide-react';

interface ActivityLogsProps {
  embedded?: boolean;
}

export const ActivityLogs: React.FC<ActivityLogsProps> = ({ embedded = false }) => {
  const { currentUser, refreshDataTrigger } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'principal') return;

    setLoading(true);

    // Set up real-time listener for activity logs stream (zero-polling)
    const unsubscribe = subscribeToActivityLogs(
      currentUser,
      (liveLogs) => {
        setLogs(liveLogs);
        setLoading(false);
      },
      (err) => {
        console.warn('Real-time activity logs listener notice, falling back:', err);
        getActivityLogs(currentUser, 100).then(res => {
          if (res.success && res.data) {
            setLogs(res.data);
          }
          setLoading(false);
        });
      },
      100
    );

    return () => {
      unsubscribe();
    };
  }, [currentUser, refreshDataTrigger]);

  const handleManualRefresh = async () => {
    if (!currentUser || currentUser.role !== 'principal') return;
    setLoading(true);
    try {
      const opRes = await getActivityLogs(currentUser, 100);
      if (opRes.success && opRes.data) {
        setLogs(opRes.data);
      }
    } finally {
      setLoading(false);
    }
  };

  if (currentUser?.role !== 'principal') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Access Restricted</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Audit activity logs and security compliance streams are accessible exclusively to the School Principal and executive administrative leadership.
        </p>
      </div>
    );
  }

  const filteredLogs = logs.filter(log => {
    const matchesStatus =
      filterStatus === 'ALL' || log.status === filterStatus;
    const matchesSearch =
      searchQuery === '' ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userRole.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: ActivityLog['status']) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Success</span>
          </span>
        );
      case 'ACCESS_DENIED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            <span>Access Denied</span>
          </span>
        );
      case 'FAILURE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            <span>Failure</span>
          </span>
        );
      default:
        return null;
    }
  };

  const getRoleBadge = (role: string) => {
    const roleColors: Record<string, string> = {
      principal: 'bg-purple-50 text-purple-700 border-purple-200',
      teacher: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      parent: 'bg-amber-50 text-amber-700 border-amber-200',
      student: 'bg-blue-50 text-blue-700 border-blue-200',
    };
    return (
      <span
        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
          roleColors[role] || 'bg-slate-100 text-slate-600 border-slate-200'
        }`}
      >
        {role}
      </span>
    );
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return {
        time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        date: date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      };
    } catch {
      return { time: isoString, date: '' };
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Component Header */}
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-100/80 rounded-xl text-purple-700">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Institutional Activity &amp; Audit Logs
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/70 text-slate-700">
                Firestore Immutable
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live audit stream of attendance actions, escalation updates, and access security attempts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live Stream</span>
          </span>
          <button
            onClick={handleManualRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs"
            title="Refresh logs from Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 shrink-0 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {['ALL', 'SUCCESS', 'ACCESS_DENIED', 'FAILURE'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors shrink-0 ${
                filterStatus === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL'
                ? 'All Actions'
                : st === 'ACCESS_DENIED'
                ? 'Access Denied'
                : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search action, user, or details..."
            className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Activity Logs Table / List */}
      <div className="divide-y divide-slate-100 overflow-x-auto">
        {loading && logs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Fetching real-time audit logs from Firestore...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-1">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-700">No activity logs found</p>
            <p className="text-[11px] text-slate-400">
              {searchQuery || filterStatus !== 'ALL'
                ? 'Try adjusting your search query or filter settings.'
                : 'System actions will appear here as users perform operations.'}
            </p>
          </div>
        ) : (
          filteredLogs.map(log => {
            const { time, date } = formatTimestamp(log.timestamp);
            return (
              <div
                key={log.id}
                className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                {/* Left details */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    {getStatusBadge(log.status)}
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {log.action}
                    </span>
                    {getRoleBadge(log.userRole)}
                    <span className="text-slate-500 font-medium">• {log.userName}</span>
                  </div>

                  <p className="text-slate-600 text-xs leading-relaxed font-sans pr-4">
                    {log.details}
                  </p>
                </div>

                {/* Right metadata (Timestamp & Resource) */}
                <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1 font-mono text-slate-600 font-semibold">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{time}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{date}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span>Showing {filteredLogs.length} audit event{filteredLogs.length === 1 ? '' : 's'}</span>
        <span className="flex items-center gap-1.5 font-medium text-purple-700">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse"></span>
          Live Audit Stream Active
        </span>
      </div>
    </div>
  );
};

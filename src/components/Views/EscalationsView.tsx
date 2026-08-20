import React, { useState, useEffect } from 'react';
import { useAuth } from '../../services/authContext';
import { getEscalationRequests, updateEscalationStatus } from '../../services/dbOperations';
import { EscalationRequest } from '../../types';
import {
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  HelpCircle,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

export const EscalationsView: React.FC<{ onOpenEscalationModal: (prefill?: any) => void }> = ({
  onOpenEscalationModal,
}) => {
  const { currentUser, refreshDataTrigger, triggerRefresh } = useAuth();
  const [escalations, setEscalations] = useState<EscalationRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadData() {
      if (!currentUser) return;
      try {
        setLoading(true);
        const res = await getEscalationRequests(currentUser);
        if (res.success && res.data) {
          setEscalations(res.data);
        }
      } catch (err) {
        console.error('Failed to load escalations:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser, refreshDataTrigger]);

  const handleResolve = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateEscalationStatus(
        currentUser,
        id,
        'Resolved',
        'Inquiry verified and addressed by teacher/admin.'
      );
      triggerRefresh();
    } catch (err) {
      console.error('Failed to resolve escalation:', err);
    }
  };

  const isStaff = currentUser?.role === 'teacher' || currentUser?.role === 'principal';

  const filtered = escalations.filter(e => {
    if (filterStatus === 'all') return true;
    return e.status.toLowerCase() === filterStatus.toLowerCase();
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <h2 className="text-xl font-bold text-slate-900">Escalation & Support Desk</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isStaff
              ? 'Review attendance discrepancies, medical excuses, and parent communication requests'
              : 'Direct communication tickets raised with your class teacher and administration'}
          </p>
        </div>

        <button
          onClick={() =>
            onOpenEscalationModal({
              category: 'Attendance Discrepancy',
              message: '',
            })
          }
          className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Escalation Request</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">Filter:</span>
        {['all', 'Open', 'Under Review', 'Resolved'].map(status => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              filterStatus.toLowerCase() === status.toLowerCase()
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Escalations Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no tickets matching the selected filter.
            </p>
          </div>
        ) : (
          filtered.map(ticket => {
            const isResolved = ticket.status === 'Resolved';

            return (
              <div
                key={ticket.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        ticket.category === 'Attendance Discrepancy'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {ticket.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ID: {ticket.id}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {new Date(ticket.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-900">
                    Regarding: {ticket.studentName}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      (Raised by {ticket.userName}, {ticket.userRole})
                    </span>
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    "{ticket.message}"
                  </p>

                  {ticket.responseNotes && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      Response: {ticket.responseNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      isResolved
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {ticket.status}
                  </span>

                  {isStaff && !isResolved && (
                    <button
                      onClick={() => handleResolve(ticket.id)}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

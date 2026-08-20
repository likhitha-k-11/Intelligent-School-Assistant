import React, { useState } from 'react';
import { useAuth } from '../../services/authContext';
import { createEscalationRequest } from '../../services/dbOperations';
import { EscalationRequest } from '../../types';
import { X, AlertTriangle, Send, CheckCircle2, HelpCircle } from 'lucide-react';

interface EscalationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: {
    category?: EscalationRequest['category'];
    message?: string;
  };
}

export const EscalationModal: React.FC<EscalationModalProps> = ({ isOpen, onClose, initialData }) => {
  const { currentUser, triggerRefresh } = useAuth();
  const [category, setCategory] = useState<EscalationRequest['category']>(
    initialData?.category || 'Attendance Discrepancy'
  );
  const [message, setMessage] = useState<string>(initialData?.message || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  if (!isOpen || !currentUser) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSubmitting(true);
    try {
      await createEscalationRequest(currentUser, {
        category,
        message: message.trim(),
        studentId: currentUser.studentId,
        studentName: currentUser.role === 'student' ? currentUser.name : 'Rahul Sharma',
      });
      setIsSuccess(true);
      triggerRefresh();
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        setMessage('');
      }, 1400);
    } catch (err) {
      console.error('Failed to submit escalation:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95">
        {/* Modal Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-100 rounded-xl text-rose-600">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Raise Escalation Request</h3>
              <p className="text-[11px] text-slate-500">
                Direct communication with Class Teacher (Mrs. Ananya Sen)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Ticket Submitted Successfully!</h4>
            <p className="text-xs text-slate-500">
              Your inquiry has been routed to the school administration desk.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Issue Category:
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="Attendance Discrepancy">Attendance Discrepancy / Correction</option>
                <option value="Academic Inquiry">Academic Inquiry / Syllabus</option>
                <option value="Leave Request">Leave Request / Medical Excuse</option>
                <option value="Fee Inquiry">Fee Inquiry / Receipts</option>
                <option value="General">General Administrative Support</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Detailed Description / Reason:
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Explain the attendance discrepancy, date involved, or specific inquiry..."
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800">
              <span className="font-bold block">Notice:</span>
              Escalation tickets are reviewed within 24 hours by designated section teachers and recorded in the audit ledger.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !message.trim()}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Escalation'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import { ShieldAlert, LogOut, Mail, HelpCircle, ArrowLeft } from 'lucide-react';

interface UnresolvedRoleScreenProps {
  error: string;
  onLogout: () => Promise<void>;
}

export const UnresolvedRoleScreen: React.FC<UnresolvedRoleScreenProps> = ({ error, onLogout }) => {
  return (
    <div className="min-h-screen w-full bg-[#0F172A] flex flex-col justify-between font-sans antialiased text-slate-100 p-4 sm:p-6">
      {/* Header */}
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-xl text-white shadow-lg shadow-indigo-500/25">
            X
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">XYZ AI</span>
            <p className="text-[11px] text-slate-400">Institutional Access Gateway</p>
          </div>
        </div>
      </header>

      {/* Main Error Box */}
      <main className="max-w-xl w-full mx-auto my-auto bg-slate-900/90 rounded-3xl border border-rose-900/40 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-rose-950/80 border border-rose-800/80 rounded-2xl text-rose-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Access Authorization Notice
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight">
              School Role Not Assigned
            </h1>
          </div>
        </div>

        <div className="p-4 bg-slate-950/70 rounded-2xl border border-slate-800 space-y-2 text-xs leading-relaxed text-slate-300">
          <p className="font-semibold text-rose-200">{error}</p>
          <p className="text-slate-400">
            Under school policy, unassigned accounts are blocked from accessing Student, Parent, Teacher, or Principal ledgers.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            onClick={onLogout}
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <LogOut className="w-4 h-4" />
            <span>Return to Login & Select Portal</span>
          </button>

          <a
            href="mailto:admin@xyzschool.demo?subject=Role%20Assignment%20Request"
            className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-slate-700"
          >
            <Mail className="w-4 h-4 text-slate-400" />
            <span>Contact School Administration</span>
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto w-full text-center py-4 text-xs text-slate-400 border-t border-slate-800">
        <p className="text-[11px]">XYZ AI School Management • Role-Based Access Control</p>
      </footer>
    </div>
  );
};

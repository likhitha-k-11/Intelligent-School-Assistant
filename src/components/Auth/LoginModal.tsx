import React, { useState } from 'react';
import { useAuth } from '../../services/authContext';
import { UserRole } from '../../types';
import {
  GraduationCap,
  Users,
  Briefcase,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  School,
  Lock,
} from 'lucide-react';

export const LoginModal: React.FC = () => {
  const { isLoginModalOpen, login, loginWithGoogle, demoUsers, isLoading, isFirestoreConnected } = useAuth();
  const [customEmail, setCustomEmail] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isLoginModalOpen) return null;

  const handleDemoSelect = async (email: string) => {
    setErrorMsg(null);
    try {
      await login(email);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed');
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setErrorMsg(err.message || 'Google Sign-In failed');
    }
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEmail.trim()) return;
    setErrorMsg(null);
    try {
      await login(customEmail.trim());
    } catch (err: any) {
      setErrorMsg('User not found. Please click one of the demo role buttons below.');
    }
  };

  const personaList = [
    {
      role: 'parent',
      title: 'Parent Portal',
      name: 'Priya Sharma (Parent of Rahul)',
      email: 'parent@xyzschool.demo',
      icon: Users,
      desc: 'Check child attendance, test access limits on other students, & raise tickets',
      accent: 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-700',
    },
    {
      role: 'student',
      title: 'Student Portal',
      name: 'Rahul Sharma (Class 10-A)',
      email: 'student@xyzschool.demo',
      icon: GraduationCap,
      desc: 'Check attendance rate, absent days breakdown, today timetable & circulars',
      accent: 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-700',
    },
    {
      role: 'teacher',
      title: 'Teacher Portal',
      name: 'Mrs. Ananya Sen (Class Teacher 10-A)',
      email: 'teacher@xyzschool.demo',
      icon: Briefcase,
      desc: 'Mark student attendance via AI, review class registers, resolve escalations',
      accent: 'border-amber-200 bg-amber-50/50 hover:bg-amber-50 text-amber-700',
    },
    {
      role: 'principal',
      title: 'Principal Portal',
      name: 'Dr. V. K. Malhotra (Head of School)',
      email: 'principal@xyzschool.demo',
      icon: ShieldCheck,
      desc: 'Executive school analytics, class comparisons, lowest attendance alerts',
      accent: 'border-purple-200 bg-purple-50/50 hover:bg-purple-50 text-purple-700',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in zoom-in-95">
        {/* Brand Banner */}
        <div className="bg-[#0F172A] p-6 text-white text-center space-y-2 border-b border-slate-800">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center font-black text-2xl mx-auto shadow-lg shadow-indigo-500/30">
            X
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            XYZ AI – Intelligent School Assistant
          </h2>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            Select a verified demo account to experience role-aware AI conversations, database-driven attendance, and real-time operations.
          </p>
        </div>

        {/* Demo Personas Grid */}
        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold text-center">
              {errorMsg}
            </div>
          )}

          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            1-Click Demo Personas:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {personaList.map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.email}
                  onClick={() => handleDemoSelect(item.email)}
                  disabled={isLoading}
                  className={`p-4 rounded-2xl border text-left transition-all hover:scale-[1.01] active:scale-[0.99] flex flex-col justify-between space-y-3 ${item.accent}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-white rounded-xl shadow-xs">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-wider">{item.title}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 opacity-70" />
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{item.email}</p>
                    <p className="text-[11px] text-slate-600 mt-2 leading-snug">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Google Sign-In & Manual Login */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Sign in with Google Firebase Auth</span>
            </button>

            <form onSubmit={handleCustomLogin} className="flex gap-2">
              <input
                type="email"
                placeholder="Or enter email address..."
                value={customEmail}
                onChange={e => setCustomEmail(e.target.value)}
                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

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
  Mail,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface PortalConfig {
  role: UserRole;
  title: string;
  subtitle: string;
  name: string;
  defaultEmail: string;
  icon: React.ElementType;
  badge: string;
  accentColor: string;
  accentBg: string;
  borderColor: string;
  focusRing: string;
  buttonBg: string;
  buttonHover: string;
  description: string;
  features: string[];
}

const PORTALS: Record<UserRole, PortalConfig> = {
  student: {
    role: 'student',
    title: 'Student Portal',
    subtitle: 'Access timetable, attendance percentage, and class notices',
    name: 'Rahul Sharma (Class 10-A)',
    defaultEmail: 'student@xyzschool.demo',
    icon: GraduationCap,
    badge: 'Grade 10-A Student',
    accentColor: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    focusRing: 'focus:ring-emerald-500',
    buttonBg: 'bg-emerald-600',
    buttonHover: 'hover:bg-emerald-700',
    description: 'Track academic attendance records, subject schedules, and upcoming examinations.',
    features: [
      'Personal attendance breakdown & absence history',
      'Daily 8-period timetable with room assignments',
      'School circulars and examination datesheets',
      'AI assistant for schedule and attendance queries',
    ],
  },
  parent: {
    role: 'parent',
    title: 'Parent Portal',
    subtitle: 'Monitor ward progress, verify attendance, and raise tickets',
    name: 'Priya Sharma (Parent of Rahul)',
    defaultEmail: 'parent@xyzschool.demo',
    icon: Users,
    badge: 'Verified Parent / Guardian',
    accentColor: 'text-indigo-700',
    accentBg: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    focusRing: 'focus:ring-indigo-500',
    buttonBg: 'bg-indigo-600',
    buttonHover: 'hover:bg-indigo-700',
    description: 'Stay informed on your child’s daily attendance, school announcements, and support escalations.',
    features: [
      'Real-time child attendance rate & monthly trends',
      'Raise support tickets with school administration',
      'Privacy enforcement: Access strictly restricted to ward data',
      'Direct communication channel with class teachers',
    ],
  },
  teacher: {
    role: 'teacher',
    title: 'Teacher Portal',
    subtitle: 'Mark daily attendance, manage class rosters, and resolve inquiries',
    name: 'Mrs. Ananya Sen (Class Teacher 10-A)',
    defaultEmail: 'teacher@xyzschool.demo',
    icon: Briefcase,
    badge: 'Faculty Member (Class 10-A & 10-B)',
    accentColor: 'text-amber-700',
    accentBg: 'bg-amber-50',
    borderColor: 'border-amber-200',
    focusRing: 'focus:ring-amber-500',
    buttonBg: 'bg-amber-600',
    buttonHover: 'hover:bg-amber-700',
    description: 'Record and update student attendance rosters, review timetable allocations, and address tickets.',
    features: [
      'AI-assisted and 1-click student attendance marking',
      'Assigned section registers (Class 10-A, 10-B)',
      'Review and update parent escalation requests',
      'Publish circulars and period schedule updates',
    ],
  },
  principal: {
    role: 'principal',
    title: 'Principal Portal',
    subtitle: 'Executive school analytics, audit logs, and institutional oversight',
    name: 'Dr. V. K. Malhotra (Head of School)',
    defaultEmail: 'principal@xyzschool.demo',
    icon: ShieldCheck,
    badge: 'Executive Administration',
    accentColor: 'text-purple-700',
    accentBg: 'bg-purple-50',
    borderColor: 'border-purple-200',
    focusRing: 'focus:ring-purple-500',
    buttonBg: 'bg-purple-600',
    buttonHover: 'hover:bg-purple-700',
    description: 'School-wide attendance analytics, class-by-class metrics, low attendance alerts, and audit trail.',
    features: [
      'Institution-wide attendance metrics & daily averages',
      'Comparative class attendance performance',
      'Critical alerts: Students below 75% attendance threshold',
      'Comprehensive security audit & activity logs',
    ],
  },
};

export const LoginScreen: React.FC = () => {
  const { login, loginWithRole, loginWithGoogle, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('parent');
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const currentPortal = PORTALS[selectedRole];
  const PortalIcon = currentPortal.icon;

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setEmailInput('');
    setPasswordInput('');
    setErrorMsg(null);
  };

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const emailToUse = emailInput.trim() || currentPortal.defaultEmail;

    setIsSubmitting(true);
    try {
      await login(emailToUse);
    } catch (err: any) {
      setErrorMsg(
        err.message ||
          `Unable to authenticate for ${currentPortal.title}. Please verify your credentials or use the one-click verified access.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifiedAccess = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await loginWithRole(selectedRole);
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setErrorMsg(err.message || 'Google Sign-In was cancelled or failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="login-screen-root" className="min-h-screen w-full bg-[#0F172A] flex flex-col justify-between font-sans antialiased text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Top Institutional Header */}
      <header className="w-full border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-xl text-white shadow-lg shadow-indigo-500/25">
              X
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">XYZ AI</span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-950/80 text-indigo-300 border border-indigo-700/50 font-medium">
                  School Management Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Institutional Access & Authentication Gateway</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="font-medium">RBAC Security Active</span>
          </div>
        </div>
      </header>

      {/* Main Authentication Flow Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col justify-center">
        {/* Welcome Intro */}
        <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            Sign In to Your School Portal
          </h1>
          <p className="text-sm sm:text-base text-slate-300 font-normal">
            Select your assigned role to access attendance tracking, daily schedules, circulars, and the AI assistant.
          </p>
        </div>

        {/* 4-Role Portal Selection Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 max-w-4xl mx-auto w-full">
          {(['student', 'parent', 'teacher', 'principal'] as UserRole[]).map(roleKey => {
            const p = PORTALS[roleKey];
            const Icon = p.icon;
            const isSelected = selectedRole === roleKey;

            return (
              <button
                key={roleKey}
                id={`portal-tab-${roleKey}`}
                onClick={() => handleRoleChange(roleKey)}
                type="button"
                className={`relative p-3.5 sm:p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-slate-800/90 border-indigo-500 ring-2 ring-indigo-500/30 shadow-xl shadow-indigo-950/50'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-850 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected ? `${p.accentBg} ${p.accentColor}` : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/80"></span>
                  )}
                </div>

                <div>
                  <h3
                    className={`text-xs sm:text-sm font-bold tracking-tight ${
                      isSelected ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {p.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{p.badge}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Portal Sign-In Card */}
        <div className="max-w-4xl mx-auto w-full bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden backdrop-blur-md grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Role Details & Features */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-950/60 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-2xl ${currentPortal.accentBg} ${currentPortal.accentColor}`}>
                  <PortalIcon className="w-6 h-6" />
                </div>
                <div>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${currentPortal.accentColor}`}>
                    {currentPortal.badge}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {currentPortal.title}
                  </h2>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{currentPortal.description}</p>

              <div className="pt-2 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Portal Capabilities:
                </p>
                {currentPortal.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Test Persona Info Box */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800/90 space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Default Verified Profile
              </p>
              <p className="text-xs font-semibold text-white">{currentPortal.name}</p>
              <p className="text-[11px] font-mono text-slate-400">{currentPortal.defaultEmail}</p>
            </div>
          </div>

          {/* Right Column: Interactive Login Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-6">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 1-Click Fast Verified Sign-In */}
            <div className="space-y-2">
              <button
                id="btn-verified-access"
                type="button"
                onClick={handleVerifiedAccess}
                disabled={isLoading || isSubmitting}
                className={`w-full py-3.5 px-4 rounded-xl text-white font-bold text-xs sm:text-sm shadow-lg transition-all flex items-center justify-center gap-2 group ${currentPortal.buttonBg} ${currentPortal.buttonHover} active:scale-[0.99] disabled:opacity-50`}
              >
                <span>Enter as {currentPortal.title}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <p className="text-[11px] text-center text-slate-400">
                Instant authentication using verified institutional test profile
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-800"></div>
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                or sign in with credentials
              </span>
              <div className="flex-1 h-px bg-slate-800"></div>
            </div>

            {/* Custom Credentials Form */}
            <form onSubmit={handleCustomLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Institutional Email or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-institutional-email"
                    type="email"
                    value={emailInput}
                    onChange={e => setEmailInput(e.target.value)}
                    placeholder={currentPortal.defaultEmail}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/70 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-password"
                    type="password"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950/70 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <button
                id="btn-custom-credentials-login"
                type="submit"
                disabled={isLoading || isSubmitting}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                <span>Sign In with Email</span>
              </button>
            </form>

            {/* Google Sign-In */}
            <div className="pt-2 border-t border-slate-800/80">
              <button
                id="btn-google-signin"
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading || isSubmitting}
                className="w-full py-2.5 px-4 bg-slate-950 hover:bg-slate-900 border border-slate-700/90 rounded-xl text-xs font-bold text-slate-200 shadow-xs flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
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
                <span>Continue with Google Workspace</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Compliance & Security Notice */}
      <footer className="w-full border-t border-slate-800/80 bg-slate-950/60 px-6 py-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-slate-400">
            © {new Date().getFullYear()} XYZ AI School Management. Secure Role-Based Access Control (RBAC) active.
          </p>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Firestore Protected</span>
            <span>•</span>
            <span>Zero-Trust Privacy</span>
            <span>•</span>
            <span>Support: admin@xyzschool.demo</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

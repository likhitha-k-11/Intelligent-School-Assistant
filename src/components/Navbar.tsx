import React, { useState } from 'react';
import { useAuth } from '../services/authContext';
import { UserRole } from '../types';
import {
  Sparkles,
  Bell,
  LogOut,
  ChevronDown,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  Users,
  Briefcase,
  Layers,
  HelpCircle,
} from 'lucide-react';

export const Navbar: React.FC<{ onOpenEscalationModal?: () => void }> = ({ onOpenEscalationModal }) => {
  const { currentUser, switchRole, logout, setActiveView, activeView } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  if (!currentUser) return null;

  const roleMeta: Record<UserRole, { label: string; bg: string; text: string; icon: any; border: string }> = {
    student: {
      label: 'Student (Rahul Sharma)',
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      text: 'text-emerald-600',
      icon: GraduationCap,
      border: 'border-emerald-500',
    },
    parent: {
      label: 'Parent (Priya Sharma)',
      bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      text: 'text-indigo-600',
      icon: Users,
      border: 'border-indigo-500',
    },
    teacher: {
      label: 'Teacher (Mrs. Ananya Sen)',
      bg: 'bg-amber-50 text-amber-700 border-amber-200',
      text: 'text-amber-600',
      icon: Briefcase,
      border: 'border-amber-500',
    },
    principal: {
      label: 'Principal (Dr. V. K. Malhotra)',
      bg: 'bg-purple-50 text-purple-700 border-purple-200',
      text: 'text-purple-600',
      icon: ShieldCheck,
      border: 'border-purple-500',
    },
  };

  const currentMeta = roleMeta[currentUser.role];

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between z-20 shrink-0">
      {/* Brand & Context */}
      <div className="flex items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight">
              XYZ AI <span className="text-slate-400 font-normal text-sm sm:text-base">| School Management</span>
            </h1>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Sparkles className="w-3 h-3 text-indigo-500" />
              Gemini Powered
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Active Persona:{' '}
            <span className={`font-semibold capitalize ${currentMeta.text}`}>
              {currentUser.role} ({currentUser.name})
            </span>
          </p>
        </div>
      </div>

      {/* Action Controls & Persona Quick Switcher */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Quick Demo Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors shadow-xs"
            title="Switch Demo Role Account"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Demo Switch:</span>
            <span className="font-bold capitalize text-slate-900">{currentUser.role}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 py-1.5 border-b border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Select Demo Persona
                </p>
                <p className="text-xs text-slate-500">Test role-based authorization & AI workflows</p>
              </div>

              <div className="p-1 space-y-1">
                {(['parent', 'student', 'teacher', 'principal'] as UserRole[]).map(role => {
                  const meta = roleMeta[role];
                  const Icon = meta.icon;
                  const isSelected = currentUser.role === role;

                  return (
                    <button
                      key={role}
                      onClick={() => {
                        switchRole(role);
                        setShowRoleMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-900 font-semibold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`p-1.5 rounded-md ${meta.bg}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-bold capitalize text-slate-800">{role}</p>
                          <p className="text-[10px] text-slate-500 truncate">{meta.label}</p>
                        </div>
                      </div>
                      {isSelected && <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* AI Assistant Quick Trigger */}
        <button
          onClick={() => setActiveView('chat')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeView === 'chat'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
          <span className="hidden sm:inline">AI School Assistant</span>
          <span className="sm:hidden">AI</span>
        </button>

        {/* Raise Escalation Button for Parent/Student */}
        {(currentUser.role === 'parent' || currentUser.role === 'student') && onOpenEscalationModal && (
          <button
            onClick={onOpenEscalationModal}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-rose-500" />
            <span>Raise Escalation</span>
          </button>
        )}

        {/* Notifications Icon */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors relative"
            title="School Circulars & Alerts"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800">Recent School Notices</span>
                <button
                  onClick={() => {
                    setActiveView('announcements');
                    setShowNotifications(false);
                  }}
                  className="text-[10px] text-indigo-600 font-semibold hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="mt-2 space-y-2 max-h-60 overflow-y-auto">
                <div className="p-2 bg-indigo-50/50 rounded-lg border border-indigo-100">
                  <p className="text-xs font-bold text-slate-800">Mid-Term Exams Released</p>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                    Datesheet is now available on the portal for Grade 10 sections.
                  </p>
                  <span className="text-[9px] text-slate-400 mt-1 block">Yesterday, 09:00 AM</span>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-xs font-bold text-slate-800">PTM Scheduled this Saturday</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    09:00 AM - 01:30 PM in respective classrooms.
                  </p>
                  <span className="text-[9px] text-slate-400 mt-1 block">Aug 17</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar & Logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/30"
          />
          <button
            onClick={logout}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

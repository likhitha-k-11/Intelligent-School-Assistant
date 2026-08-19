import React from 'react';
import { useAuth } from '../services/authContext';
import {
  LayoutDashboard,
  Sparkles,
  CalendarCheck,
  Clock,
  AlertTriangle,
  Megaphone,
  LogOut,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeView, setActiveView, currentUser, logout } = useAuth();

  if (!currentUser) return null;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'chat', label: 'AI Assistant', icon: Sparkles },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'timetable', label: 'Timetable', icon: Clock },
    { id: 'escalations', label: 'Escalations', icon: AlertTriangle },
    { id: 'announcements', label: 'Circulars', icon: Megaphone },
  ] as const;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <nav className="w-16 sm:w-20 bg-[#0F172A] flex flex-col items-center py-6 gap-8 border-r border-slate-800 select-none shrink-0 z-30">
      {/* Brand Icon */}
      <button
        onClick={() => setActiveView('dashboard')}
        className="w-11 h-11 bg-indigo-600 hover:bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-black text-2xl transition-transform active:scale-95"
        title="XYZ AI School Management"
      >
        X
      </button>

      {/* Navigation Icons */}
      <div className="flex flex-col gap-3 sm:gap-4 w-full px-2 items-center">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`p-3 rounded-xl transition-all relative group flex items-center justify-center ${
                isActive
                  ? 'bg-slate-800 text-indigo-400 shadow-inner'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
              title={item.label}
            >
              <Icon className="w-5 h-5" />

              {/* Active Indicator Bar */}
              {isActive && (
                <span className="absolute -left-2 top-2 bottom-2 w-1 bg-indigo-500 rounded-r-full"></span>
              )}

              {/* Floating Tooltip on Hover */}
              <span className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-xl whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 border border-slate-700">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* User Initials Avatar at bottom */}
      <div className="mt-auto flex flex-col items-center gap-3">
        <button
          onClick={logout}
          className="p-2.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800/80 rounded-xl transition-colors"
          title="Logout from XYZ AI"
        >
          <LogOut className="w-4 h-4" />
        </button>

        <div
          className="w-10 h-10 rounded-full bg-slate-800 border-2 border-indigo-500/80 overflow-hidden flex items-center justify-center text-xs text-white font-black tracking-wider shadow-md"
          title={`${currentUser.name} (${currentUser.role})`}
        >
          {getInitials(currentUser.name)}
        </div>
      </div>
    </nav>
  );
};

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './services/authContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { StudentDashboard } from './components/Dashboards/StudentDashboard';
import { ParentDashboard } from './components/Dashboards/ParentDashboard';
import { TeacherDashboard } from './components/Dashboards/TeacherDashboard';
import { PrincipalDashboard } from './components/Dashboards/PrincipalDashboard';
import { ChatInterface } from './components/Chat/ChatInterface';
import { AttendanceView } from './components/Views/AttendanceView';
import { TimetableView } from './components/Views/TimetableView';
import { EscalationsView } from './components/Views/EscalationsView';
import { AnnouncementsView } from './components/Views/AnnouncementsView';
import { EscalationModal } from './components/Modals/EscalationModal';
import { LoginScreen } from './components/Auth/LoginScreen';
import { UnresolvedRoleScreen } from './components/Auth/UnresolvedRoleScreen';

const MainApplication: React.FC = () => {
  const { currentUser, isLoading, authError, logout, activeView, openChatWithPrompt } = useAuth();
  const [isEscalationModalOpen, setIsEscalationModalOpen] = useState<boolean>(false);
  const [escalationInitialData, setEscalationInitialData] = useState<any>(null);

  const handleOpenEscalationModal = (prefill?: any) => {
    setEscalationInitialData(prefill || null);
    setIsEscalationModalOpen(true);
  };

  // 1. Loading Gateway State
  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#0F172A] text-white">
        <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center font-black text-2xl mb-4 shadow-xl shadow-indigo-500/30 animate-pulse">
          X
        </div>
        <div className="flex items-center gap-3 text-slate-300 text-sm font-medium">
          <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
          <span>Verifying School Portal Credentials...</span>
        </div>
      </div>
    );
  }

  // 2. Unresolved Role Error Screen (Requirement 11)
  if (authError) {
    return <UnresolvedRoleScreen error={authError} onLogout={logout} />;
  }

  // 3. Unauthenticated State (Requirements 1, 2, 3) -> Render ONLY the Login / Welcome Screen
  if (!currentUser) {
    return <LoginScreen />;
  }

  // 4. Authenticated Role Routing
  const renderActiveContent = () => {
    if (activeView === 'chat') {
      return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-7rem)]">
          <ChatInterface onOpenEscalationModal={handleOpenEscalationModal} />
        </div>
      );
    }

    if (activeView === 'attendance') {
      return <AttendanceView />;
    }

    if (activeView === 'timetable') {
      return <TimetableView />;
    }

    if (activeView === 'escalations') {
      return <EscalationsView onOpenEscalationModal={handleOpenEscalationModal} />;
    }

    if (activeView === 'announcements') {
      return <AnnouncementsView />;
    }

    // Role-Specific Primary Dashboard (Requirement 7)
    if (currentUser.role === 'student') {
      return <StudentDashboard onOpenPrompt={openChatWithPrompt} />;
    }
    if (currentUser.role === 'parent') {
      return (
        <ParentDashboard
          onOpenPrompt={openChatWithPrompt}
          onOpenEscalationModal={handleOpenEscalationModal}
        />
      );
    }
    if (currentUser.role === 'teacher') {
      return <TeacherDashboard onOpenPrompt={openChatWithPrompt} />;
    }
    if (currentUser.role === 'principal') {
      return <PrincipalDashboard onOpenPrompt={openChatWithPrompt} />;
    }

    return null;
  };

  return (
    <div className="h-screen w-screen flex bg-[#F1F5F9] font-sans antialiased overflow-hidden text-slate-800">
      {/* Dark Slate Left Navigation Sidebar */}
      <Sidebar />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar onOpenEscalationModal={() => handleOpenEscalationModal()} />

        {/* Scrollable Dashboard View Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {renderActiveContent()}
          </div>
        </main>
      </div>

      {/* Global Modals */}
      <EscalationModal
        isOpen={isEscalationModalOpen}
        onClose={() => setIsEscalationModalOpen(false)}
        initialData={escalationInitialData}
      />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <MainApplication />
    </AuthProvider>
  );
}

export default App;

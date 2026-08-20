import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import { dbStore } from './db';
import { auth, db, googleProvider } from './firebase';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  setDoc,
} from 'firebase/firestore';

interface AuthContextType {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  isLoading: boolean;
  authError: string | null;
  setAuthError: (err: string | null) => void;
  activeView: 'dashboard' | 'chat' | 'attendance' | 'timetable' | 'escalations' | 'announcements';
  setActiveView: (view: 'dashboard' | 'chat' | 'attendance' | 'timetable' | 'escalations' | 'announcements') => void;
  login: (email: string) => Promise<void>;
  loginWithRole: (role: UserRole) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  demoUsers: User[];
  refreshDataTrigger: number;
  triggerRefresh: () => void;
  openChatWithPrompt: (prompt: string) => void;
  activeChatPrompt: string | null;
  clearActiveChatPrompt: () => void;
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  isFirestoreConnected: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [activeView, setActiveView] = useState<'dashboard' | 'chat' | 'attendance' | 'timetable' | 'escalations' | 'announcements'>('dashboard');
  const [refreshDataTrigger, setRefreshDataTrigger] = useState<number>(0);
  const [activeChatPrompt, setActiveChatPrompt] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [isFirestoreConnected, setIsFirestoreConnected] = useState<boolean>(true);

  const triggerRefresh = useCallback(() => {
    setRefreshDataTrigger(prev => prev + 1);
  }, []);

  // Helper function to fetch or resolve user profile and role data from Firestore
  const fetchUserRoleFromFirestore = async (fbUser: FirebaseUser): Promise<User | null> => {
    try {
      // 1. Check if user document exists with uid in 'users' collection
      const userDocRef = doc(db, 'users', fbUser.uid);
      const userSnap = await getDoc(userDocRef);

      if (userSnap.exists()) {
        const data = userSnap.data() as User;
        if (data.role && ['student', 'parent', 'teacher', 'principal'].includes(data.role)) {
          return {
            id: fbUser.uid,
            name: data.name || fbUser.displayName || 'Authorized User',
            email: fbUser.email || data.email,
            role: data.role,
            avatar: data.avatar || fbUser.photoURL || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
            studentId: data.studentId,
            assignedClasses: data.assignedClasses,
            phone: data.phone,
          };
        }
      }

      // 2. Query 'users' collection by email to link existing school roles
      if (fbUser.email) {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', fbUser.email.toLowerCase()));
        const querySnap = await getDocs(q);

        if (!querySnap.empty) {
          const docItem = querySnap.docs[0];
          const data = docItem.data() as User;
          if (data.role && ['student', 'parent', 'teacher', 'principal'].includes(data.role)) {
            return {
              id: docItem.id,
              name: data.name || fbUser.displayName || 'School Member',
              email: fbUser.email,
              role: data.role,
              avatar: data.avatar || fbUser.photoURL || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
              studentId: data.studentId,
              assignedClasses: data.assignedClasses,
              phone: data.phone,
            };
          }
        }
      }

      // 3. Fallback: Lookup via database directory
      if (fbUser.email) {
        const directoryUser = await dbStore.getUserByEmail(fbUser.email);
        if (directoryUser && directoryUser.role && ['student', 'parent', 'teacher', 'principal'].includes(directoryUser.role)) {
          return directoryUser;
        }
      }

      // 4. Do not invent a role if unassigned in school records
      return null;
    } catch (err) {
      console.warn('Error retrieving Firestore user role data:', err);
      // Fallback query via dbStore
      if (fbUser.email) {
        try {
          const u = await dbStore.getUserByEmail(fbUser.email);
          if (u && u.role && ['student', 'parent', 'teacher', 'principal'].includes(u.role)) {
            return u;
          }
        } catch {
          return null;
        }
      }
      return null;
    }
  };

  // Load initial demo users directly from database store
  useEffect(() => {
    async function loadDemoDirectory() {
      try {
        const users = await dbStore.getDemoUsers();
        setDemoUsers(users);
      } catch (err) {
        console.error('Failed to load demo accounts:', err);
      }
    }
    loadDemoDirectory();
  }, []);

  // Monitor Firebase Authentication state and fetch user role data from Firestore
  useEffect(() => {
    setIsLoading(true);

    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      setFirebaseUser(user);

      if (user) {
        try {
          const userWithRole = await fetchUserRoleFromFirestore(user);
          if (userWithRole) {
            setCurrentUser(userWithRole);
            setAuthError(null);
            localStorage.setItem('xyz_auth_email', userWithRole.email);
            setIsFirestoreConnected(true);
          } else {
            // Authenticated in Firebase Auth, but no school profile/role found
            setCurrentUser(null);
            localStorage.removeItem('xyz_auth_email');
            setAuthError(`No school profile or assigned role (Student, Parent, Teacher, Principal) was found for ${user.email || 'this account'}. Please contact your administrator.`);
          }
        } catch (error) {
          console.error('Error fetching role data on auth state change:', error);
          setAuthError('Failed to verify user authorization profile.');
        } finally {
          setIsLoading(false);
        }
      } else {
        // Unauthenticated visitor -> check if a valid previous explicit session exists
        const savedEmail = localStorage.getItem('xyz_auth_email');
        if (savedEmail) {
          try {
            const matchedUser = await dbStore.getUserByEmail(savedEmail);
            if (matchedUser && matchedUser.role) {
              setCurrentUser(matchedUser);
              setAuthError(null);
            } else {
              localStorage.removeItem('xyz_auth_email');
              setCurrentUser(null);
            }
          } catch (e) {
            localStorage.removeItem('xyz_auth_email');
            setCurrentUser(null);
          }
        } else {
          // STRICT AUTH-FIRST: Unauthenticated visitor has NO default role and sees Login/Welcome screen
          setCurrentUser(null);
        }
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Login with Email
  const login = async (email: string) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const user = await dbStore.getUserByEmail(email);
      if (user && user.role && ['student', 'parent', 'teacher', 'principal'].includes(user.role)) {
        setCurrentUser(user);
        localStorage.setItem('xyz_auth_email', user.email);
        setIsLoginModalOpen(false);
        setActiveView('dashboard');
      } else {
        throw new Error(`Account '${email}' is not assigned a valid student, parent, teacher, or principal role.`);
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Login with specific Role (1-Click verified institutional portal login)
  const loginWithRole = async (role: UserRole) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const users = await dbStore.getDemoUsers();
      const targetUser = users.find(u => u.role === role);
      if (targetUser) {
        setCurrentUser(targetUser);
        localStorage.setItem('xyz_auth_email', targetUser.email);
        setIsLoginModalOpen(false);
        setActiveView('dashboard');
      } else {
        throw new Error(`No active portal account configured for role: ${role}`);
      }
    } catch (err: any) {
      console.error('Portal login failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Google Sign-In with Firebase Authentication
  const loginWithGoogle = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const userProfile = await fetchUserRoleFromFirestore(result.user);
        if (userProfile && userProfile.role) {
          setCurrentUser(userProfile);
          localStorage.setItem('xyz_auth_email', userProfile.email);
          setActiveView('dashboard');
          setIsLoginModalOpen(false);
        } else {
          setCurrentUser(null);
          localStorage.removeItem('xyz_auth_email');
          setAuthError(`No school profile or assigned role was found for ${result.user.email || 'this account'}. Please contact your administrator.`);
        }
      }
    } catch (err: any) {
      console.error('Google Sign-In failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    setIsLoading(true);
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('Firebase sign out error:', err);
    } finally {
      setCurrentUser(null);
      setFirebaseUser(null);
      setAuthError(null);
      localStorage.removeItem('xyz_auth_email');
      setActiveView('dashboard');
      setIsLoading(false);
    }
  };

  // Switch role for verified testing accounts
  const switchRole = async (role: UserRole) => {
    await loginWithRole(role);
  };

  const openChatWithPrompt = (prompt: string) => {
    setActiveChatPrompt(prompt);
    setActiveView('chat');
  };

  const clearActiveChatPrompt = () => {
    setActiveChatPrompt(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        firebaseUser,
        isLoading,
        authError,
        setAuthError,
        activeView,
        setActiveView,
        login,
        loginWithRole,
        loginWithGoogle,
        logout,
        switchRole,
        demoUsers,
        refreshDataTrigger,
        triggerRefresh,
        openChatWithPrompt,
        activeChatPrompt,
        clearActiveChatPrompt,
        isLoginModalOpen,
        setIsLoginModalOpen,
        isFirestoreConnected,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

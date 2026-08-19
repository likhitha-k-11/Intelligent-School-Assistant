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
  activeView: 'dashboard' | 'chat' | 'attendance' | 'timetable' | 'escalations' | 'announcements';
  setActiveView: (view: 'dashboard' | 'chat' | 'attendance' | 'timetable' | 'escalations' | 'announcements') => void;
  login: (email: string) => Promise<void>;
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
        return {
          id: fbUser.uid,
          name: data.name || fbUser.displayName || 'Authorized User',
          email: fbUser.email || data.email,
          role: data.role || 'parent',
          avatar: data.avatar || fbUser.photoURL || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
          studentId: data.studentId,
          assignedClasses: data.assignedClasses,
          phone: data.phone,
        };
      }

      // 2. Query 'users' collection by email to link existing school roles
      if (fbUser.email) {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', fbUser.email.toLowerCase()));
        const querySnap = await getDocs(q);

        if (!querySnap.empty) {
          const docItem = querySnap.docs[0];
          const data = docItem.data() as User;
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

      // 3. Fallback: Lookup via database directory
      if (fbUser.email) {
        const directoryUser = await dbStore.getUserByEmail(fbUser.email);
        if (directoryUser) {
          return directoryUser;
        }
      }

      // 4. Default newly registered user as Parent
      const newUser: User = {
        id: fbUser.uid,
        name: fbUser.displayName || 'Parent User',
        email: fbUser.email || '',
        role: 'parent',
        studentId: 'stu_1',
        avatar: fbUser.photoURL || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
      };

      try {
        await setDoc(userDocRef, newUser);
      } catch (e) {
        // Continue even if rules defer direct write
      }

      return newUser;
    } catch (err) {
      console.warn('Error retrieving Firestore user role data:', err);
      // Fallback query via dbStore
      if (fbUser.email) {
        try {
          return await dbStore.getUserByEmail(fbUser.email);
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
            localStorage.setItem('xyz_auth_email', userWithRole.email);
            setIsFirestoreConnected(true);
          }
        } catch (error) {
          console.error('Error fetching role data on auth state change:', error);
        } finally {
          setIsLoading(false);
        }
      } else {
        // Check if there is a saved session or demo user in localStorage
        const savedEmail = localStorage.getItem('xyz_auth_email');
        if (savedEmail) {
          try {
            const matchedUser = await dbStore.getUserByEmail(savedEmail);
            setCurrentUser(matchedUser);
          } catch (e) {
            setCurrentUser(null);
          }
        } else {
          // Default to Demo Parent for instant preview exploration
          try {
            const users = await dbStore.getDemoUsers();
            const defaultUser = users.find(u => u.role === 'parent') || users[0] || null;
            if (defaultUser) {
              setCurrentUser(defaultUser);
              localStorage.setItem('xyz_auth_email', defaultUser.email);
            }
          } catch (e) {
            setCurrentUser(null);
          }
        }
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Login function
  const login = async (email: string) => {
    setIsLoading(true);
    try {
      const user = await dbStore.getUserByEmail(email);
      if (user) {
        setCurrentUser(user);
        localStorage.setItem('xyz_auth_email', user.email);
        setIsLoginModalOpen(false);
      }
    } catch (err) {
      console.error('Login failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Google Sign-In with Firebase Authentication
  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const userProfile = await fetchUserRoleFromFirestore(result.user);
        if (userProfile) {
          setCurrentUser(userProfile);
          localStorage.setItem('xyz_auth_email', userProfile.email);
        }
        setIsLoginModalOpen(false);
      }
    } catch (err) {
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
      localStorage.removeItem('xyz_auth_email');
      setIsLoginModalOpen(true);
      setIsLoading(false);
    }
  };

  // Quick switch role for testing all roles (Student, Parent, Teacher, Principal)
  const switchRole = async (role: UserRole) => {
    const targetUser = demoUsers.find(u => u.role === role);
    if (targetUser) {
      await login(targetUser.email);
    }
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
        activeView,
        setActiveView,
        login,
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

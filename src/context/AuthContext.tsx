import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { auth } from '../lib/api';
import { Officer } from '../types';

interface AuthContextType {
  user: any | null;
  officer: Officer | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshOfficerData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [officer, setOfficer] = useState<Officer | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOfficerData = async (userId: string) => {
    try {
      const data = await auth.getOfficer(userId);
      return data;
    } catch (error) {
      console.error('Error fetching officer data:', error);
      return null;
    }
  };

  const refreshOfficerData = async () => {
    if (user) {
      const officerData = await fetchOfficerData(user.email);
      setOfficer(officerData);
    }
  };

  useEffect(() => {
    const session = auth.getSession();
    if (session?.user) {
      setUser(session.user);
      fetchOfficerData(session.user.email).then(data => {
        setOfficer(data);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      await auth.login(email, password);
      const session = auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const officerData = await fetchOfficerData(session.user.email);
        setOfficer(officerData);
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Login failed');
    }
  };

  const signOut = async () => {
    auth.logout();
    setUser(null);
    setOfficer(null);
  };

  return (
    <AuthContext.Provider value={{ user, officer, loading, signIn, signOut, refreshOfficerData }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

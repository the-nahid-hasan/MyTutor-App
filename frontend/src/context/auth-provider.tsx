'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import Cookies from 'js-cookie';
import { api } from '@/lib/api';
import type { Role, User } from '@/lib/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  refreshAuth: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readUserCookie(): User | null {
  try {
    const raw = Cookies.get('user');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const cookieUser = readUserCookie();
    if (cookieUser) {
      setUser(cookieUser);
      setLoading(false);
      return;
    }
    // No cookie — check whether the httpOnly session is still alive
    try {
      const { data } = await api.get('/auth/me');
      if (data?.user) {
        setUser(data.user);
        Cookies.set('user', JSON.stringify(data.user), { expires: 7 });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = useCallback((incoming: User) => {
    setUser(incoming);
    Cookies.set('user', JSON.stringify(incoming), { expires: 7 });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.get('/auth/logout');
    } catch {
      // best-effort; clear local state regardless
    }
    Cookies.remove('user');
    Cookies.remove('token', { path: '/' });
    setUser(null);
  }, []);

  const updateUser = useCallback((partial: Partial<User>) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...partial };
      Cookies.set('user', JSON.stringify(next), { expires: 7 });
      return next;
    });
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => (user ? roles.includes(user.role) : false),
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateUser,
        refreshAuth,
        hasRole,
        isAdmin: user?.role === 'ADMIN',
        isTeacher: user?.role === 'TEACHER',
        isStudent: user?.role === 'STUDENT',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

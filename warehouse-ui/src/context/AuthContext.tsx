import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isAuditor: boolean;
  isTechnician: boolean;
  canOperateStock: boolean;
  canViewAuditorDashboard: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('warehouse_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('warehouse_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const profile = await api.getCurrentUser();
          setUser(profile);
          localStorage.setItem('warehouse_user', JSON.stringify(profile));
        } catch {
          setUser(null);
          setToken(null);
          localStorage.removeItem('warehouse_token');
          localStorage.removeItem('warehouse_user');
        }
      }
      setIsLoading(false);
    };

    const handleAuthChange = () => {
      const savedToken = localStorage.getItem('warehouse_token');
      const savedUser = localStorage.getItem('warehouse_user');
      setToken(savedToken);
      setUser(savedUser ? JSON.parse(savedUser) : null);
    };

    window.addEventListener('auth_state_changed', handleAuthChange);
    verifyUser();

    return () => {
      window.removeEventListener('auth_state_changed', handleAuthChange);
    };
  }, [token]);

  const login = async (username: string, password: string): Promise<User> => {
    const res = await api.login({ username, password });
    localStorage.setItem('warehouse_token', res.token);
    localStorage.setItem('warehouse_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await api.logout();
    setToken(null);
    setUser(null);
  };

  const role: UserRole | undefined = user?.role;
  const isAdmin = role === 'Admin';
  const isAuditor = role === 'Auditor';
  const isTechnician = role === 'Technician';

  // Stock operations (load/unload) allowed for Technicians and Admins
  const canOperateStock = isAdmin || isTechnician;

  // Auditor dashboard allowed for Auditors and Admins
  const canViewAuditorDashboard = isAdmin || isAuditor;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        isAdmin,
        isAuditor,
        isTechnician,
        canOperateStock,
        canViewAuditorDashboard,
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

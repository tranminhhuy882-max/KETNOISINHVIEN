import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService, conversationService } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async (u) => {
    if (!u) {
      setUnread(0);
      return;
    }
    try {
      const { count } = await conversationService.unreadCount();
      setUnread(count || 0);
    } catch {
      // Bỏ qua lỗi mạng tạm thời
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { user: me } = await authService.me();
      setUser(me);
      await refreshUnread(me);
    } catch {
      setUser(null);
      setUnread(0);
    } finally {
      setLoading(false);
    }
  }, [refreshUnread]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(() => refreshUnread(user), 15000);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  const login = async (credentials) => {
    const { user: u } = await authService.login(credentials);
    setUser(u);
    await refreshUnread(u);
    return u;
  };

  const register = async (payload) => {
    const { user: u } = await authService.register(payload);
    setUser(u);
    setUnread(0);
    return u;
  };

  const resetPassword = async (payload) => {
    const { user: u } = await authService.resetPassword(payload);
    setUser(u);
    await refreshUnread(u);
    return u;
  };

  const logout = async () => {
    await authService.logout().catch(() => {});
    setUser(null);
    setUnread(0);
  };

  const switchAccount = async (userId) => {
    const { user: u } = await authService.demoSwitch(userId);
    setUser(u);
    await refreshUnread(u);
    return u;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        unread,
        refreshUser,
        refreshUnread: () => refreshUnread(user),
        login,
        register,
        resetPassword,
        logout,
        switchAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

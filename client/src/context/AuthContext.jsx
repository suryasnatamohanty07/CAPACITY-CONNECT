import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw =
      localStorage.getItem('cc_user') || sessionStorage.getItem('cc_user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
};

const hasStoredToken = () =>
  Boolean(localStorage.getItem('cc_token') || sessionStorage.getItem('cc_token'));

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(hasStoredToken);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
    sessionStorage.removeItem('cc_token');
    sessionStorage.removeItem('cc_user');
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    if (!hasStoredToken()) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      const storage = localStorage.getItem('cc_token') ? localStorage : sessionStorage;
      storage.setItem('cc_user', JSON.stringify(data.user));
      return data.user;
    } catch (_) {
      clearAuth();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshMe();
    const onUnauthorized = () => clearAuth();
    window.addEventListener('cc:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cc:unauthorized', onUnauthorized);
  }, [refreshMe, clearAuth]);

  const login = async (email, password, rememberMe = true) => {
    const { data } = await api.post('/auth/login', { email, password });
    const storage = rememberMe ? localStorage : sessionStorage;
    const other = rememberMe ? sessionStorage : localStorage;
    other.removeItem('cc_token');
    other.removeItem('cc_user');
    storage.setItem('cc_token', data.token);
    storage.setItem('cc_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  };

  const logout = () => {
    clearAuth();
  };

  const updateLocalUser = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      const storage = localStorage.getItem('cc_token') ? localStorage : sessionStorage;
      storage.setItem('cc_user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshMe,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

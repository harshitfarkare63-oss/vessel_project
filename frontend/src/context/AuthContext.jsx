import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('vmp_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('vmp_token')));

  useEffect(() => {
    let active = true;

    async function loadUser() {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const res = await apiClient.get('/auth/me/');
        if (active) {
          setUser(res.data);
        }
      } catch {
        // Token expired or invalid: clear local auth state
        localStorage.removeItem('vmp_token');
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, [token]);

  async function login(username, password) {
    const res = await apiClient.post('/auth/login/', { username, password });
    localStorage.setItem('vmp_token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload) {
    const res = await apiClient.post('/auth/register/', payload);
    localStorage.setItem('vmp_token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    try {
      await apiClient.post('/auth/logout/');
    } catch {
      // Clear local session even if server logout fails
    }
    localStorage.removeItem('vmp_token');
    setToken(null);
    setUser(null);
  }

  const isAdmin = user?.role === 'OFFICE_ADMIN';

  return (
    <AuthContext.Provider value={{ user, token, loading, isAdmin, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

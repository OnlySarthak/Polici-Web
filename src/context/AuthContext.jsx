import React, { createContext, useContext, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, logoutUser, getDashboard } from '../api/dashboard';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  /**
   * Login: calls the backend, stores session cookies (backend responsibility),
   * then fetches the full dashboard data and navigates to the correct page.
   */
  const login = useCallback(async (username, role) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      // 1. Authenticate – backend sets cookies
      await loginUser(username);

      // 2. Fetch full user + policy + application data
      const data = await getDashboard();
      setUser(data.user);
      setDashboardData(data);

      // 3. Navigate based on selected role
      if (role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/client');
      }
    } catch (err) {
      setAuthError(err.message || 'Login failed. Please check your credentials.');
      throw err; // re-throw so Login.jsx can react
    } finally {
      setAuthLoading(false);
    }
  }, [navigate]);

  /**
   * Logout: clears backend session cookies and resets local state.
   */
  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch (_) {
      // Best-effort – clear local state regardless
    } finally {
      setUser(null);
      setDashboardData(null);
      navigate('/');
    }
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, dashboardData, authLoading, authError, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);
const DEMO_MODE_ENABLED = import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('foodie_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('foodie_token'));
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [demoUsers, setDemoUsers] = useState([]);

  // Fetch demo users only when local demo mode is explicitly enabled
  useEffect(() => {
    if (!DEMO_MODE_ENABLED && !import.meta.env.DEV) {
      return;
    }
    api.getDemoUsers()
      .then((res) => {
        if (res && res.demoUsers) {
          setDemoUsers(res.demoUsers);
        }
      })
      .catch(() => {
        setDemoUsers([]);
      });
  }, []);

  const loadDriverProfile = useCallback(async () => {
    try {
      const dashData = await api.getDriverDashboard();
      if (dashData && dashData.driver) {
        setDriver(dashData.driver);
        return dashData.driver;
      }
      setDriver(null);
      return null;
    } catch {
      setDriver(null);
      return null;
    }
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    api.setToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    localStorage.setItem('foodie_user', JSON.stringify(nextUser));
  }, []);

  const clearSession = useCallback(() => {
    api.setToken(null);
    setToken(null);
    setUser(null);
    setDriver(null);
    localStorage.removeItem('foodie_token');
    localStorage.removeItem('foodie_user');
  }, []);

  const checkAuth = useCallback(async () => {
    const savedToken = localStorage.getItem('foodie_token');
    if (!savedToken) {
      clearSession();
      setLoading(false);
      return;
    }

    api.setToken(savedToken);
    try {
      const res = await api.getMe();
      if (res && res.user) {
        persistSession(savedToken, res.user);
        if (res.user.role === 'driver') {
          await loadDriverProfile();
        } else {
          setDriver(null);
        }
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession, loadDriverProfile, persistSession]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email, password) => {
    const res = await api.login(email, password);
    if (res && res.token && res.user) {
      persistSession(res.token, res.user);
      if (res.user.role === 'driver') {
        await loadDriverProfile();
      } else {
        setDriver(null);
      }
      return res;
    }
    throw new Error('Invalid login response');
  };

  const register = async (userData) => {
    const res = await api.register(userData);
    if (res && res.token && res.user) {
      persistSession(res.token, res.user);
      setDriver(null);
      return res;
    }
    throw new Error('Invalid registration response');
  };

  const registerRestaurant = async (partnerData) => {
    const res = await api.registerRestaurant(partnerData);
    if (res && res.token && res.user) {
      persistSession(res.token, res.user);
      setDriver(null);
      return res;
    }
    throw new Error('Invalid restaurant registration response');
  };

  const registerDriver = async (driverData) => {
    const res = await api.registerDriver(driverData);
    if (res && res.token && res.user) {
      persistSession(res.token, res.user);
      if (res.driver) {
        setDriver(res.driver);
      } else {
        await loadDriverProfile();
      }
      return res;
    }
    throw new Error('Invalid delivery partner registration response');
  };

  const logout = () => {
    clearSession();
  };

  const restaurantLogin = async (restaurantId, pin) => {
    const res = await api.restaurantLogin(restaurantId, pin);
    if (res && res.token && res.user) {
      persistSession(res.token, res.user);
      setDriver(null);
      return res;
    }
    throw new Error('Restaurant authentication failed');
  };

  const toggleOnline = async (isOnline) => {
    const res = await api.toggleDriverStatus(isOnline);
    if (res?.driver) {
      setDriver(res.driver);
    }
    return res;
  };

  const quickLoginAs = async (targetRole) => {
    const target = demoUsers.find((u) => u.role === targetRole);
    if (!target || !target.token) {
      throw new Error('Demo quick-login is not enabled in this environment.');
    }

    persistSession(target.token, target);
    const meRes = await api.getMe();
    if (meRes?.user) {
      persistSession(target.token, meRes.user);
      if (meRes.user.role === 'driver') {
        await loadDriverProfile();
      } else {
        setDriver(null);
      }
      return meRes.user;
    }
    return target;
  };

  const updateProfile = async (profileUpdates) => {
    const res = await api.updateProfile(profileUpdates);
    if (res && res.user) {
      setUser(res.user);
      localStorage.setItem('foodie_user', JSON.stringify(res.user));
      if (res.user.role === 'driver') {
        await loadDriverProfile();
      }
      return res.user;
    }
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        driver,
        token,
        role: user?.role || 'guest',
        loading,
        demoUsers,
        login,
        restaurantLogin,
        register,
        registerRestaurant,
        registerDriver,
        logout,
        quickLoginAs,
        toggleOnline,
        refreshDriverDashboard: loadDriverProfile,
        updateProfile,
        refreshUser: checkAuth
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

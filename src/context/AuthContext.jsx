/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useEffect, useState } from 'react';
import {
  loginUser,
  logoutUser,
  getCurrentUser,
} from '../services/authService';

const AuthContext = createContext();
const SESSION_USER_KEY = 'hypermart.session.user';

const readSessionUser = () => {
  try {
    const storedUser = sessionStorage.getItem(SESSION_USER_KEY);
    if (!storedUser) return null;

    const user = JSON.parse(storedUser);
    if (!user || typeof user !== 'object' || Array.isArray(user)) {
      sessionStorage.removeItem(SESSION_USER_KEY);
      return null;
    }

    return user;
  } catch (error) {
    console.error('Unable to read the cached session user.', error);
    clearSessionUser();
    return null;
  }
};

const cacheSessionUser = (user) => {
  try {
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Unable to cache the session user.', error);
  }
};

const clearSessionUser = () => {
  try {
    sessionStorage.removeItem(SESSION_USER_KEY);
  } catch (error) {
    console.error('Unable to clear the cached session user.', error);
  }
};

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readSessionUser);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await getCurrentUser();
      setUser(res.data.user);
      cacheSessionUser(res.data.user);
      return res.data.user;
    } catch {
      setUser(null);
      clearSessionUser();
      return null;
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await getCurrentUser();
        setUser(res.data.user);
        cacheSessionUser(res.data.user);
      } catch {
        setUser(null);
        clearSessionUser();
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (credentials) => {
    const res = await loginUser(credentials);
    setUser(res.data.user);
    cacheSessionUser(res.data.user);
    return res.data;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      clearSessionUser();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        loading,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

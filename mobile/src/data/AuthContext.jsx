import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setApiToken } from '../utils/api';

const TOKEN_KEY = '@loyaltypoint_token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [hydrating, setHydrating] = useState(true);

  const hydrate = useCallback(async () => {
    try {
      const saved = await AsyncStorage.getItem(TOKEN_KEY);
      if (saved) {
        setApiToken(saved);
        setToken(saved);
        const me = await api.get('/auth/me');
        setUser(me);
      }
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setApiToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setHydrating(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    setApiToken(data.token);
    setToken(data.token);
    setUser(data);
    return data;
  };

  const register = async ({ name, email, password, phone }) => {
    const data = await api.post('/auth/register', { name, email, password, phone });
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    setApiToken(data.token);
    setToken(data.token);
    setUser(data);
    return data;
  };

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get('/auth/me');
      setUser(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setApiToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        hydrating,
        setUser,
        login,
        register,
        refreshUser,
        logout,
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

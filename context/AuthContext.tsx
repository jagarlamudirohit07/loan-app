import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AuthResponse, LoginPayload, RegisterPayload } from '../types/auth';
import * as authService from '../services/authService';
import { useRouter, useSegments } from 'expo-router';

interface AuthContextType {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  signIn: (payload: LoginPayload) => Promise<void>;
  signUp: (payload: RegisterPayload) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    loadStorageData();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = (segments[0] as string) === 'auth';

    if (!token && !inAuthGroup) {
      // Redirect to login if not authenticated and not in auth group
      router.replace('/auth/login' as any);
    } else if (token && inAuthGroup) {
      // Redirect to tabs if authenticated and in auth group
      router.replace('/(tabs)' as any);
    }
  }, [token, segments, isLoading]);

  const loadStorageData = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('userToken');
      const storedUser = await SecureStore.getItemAsync('userData');
      if (storedToken) {
        setToken(storedToken);
      }
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to load storage data', e);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (payload: LoginPayload) => {
    const data = await authService.login(payload);
    await saveAuthData(data);
  };

  const signUp = async (payload: RegisterPayload) => {
    const data = await authService.register(payload);
    await saveAuthData(data);
  };

  const saveAuthData = async (data: AuthResponse) => {
    const { token, ...userData } = data;
    await SecureStore.setItemAsync('userToken', token);
    await SecureStore.setItemAsync('userData', JSON.stringify(userData));
    setToken(token);
    setUser(userData);
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync('userToken');
    await SecureStore.deleteItemAsync('userData');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, signIn, signUp, signOut }}>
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

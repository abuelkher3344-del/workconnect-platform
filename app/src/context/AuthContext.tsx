import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
} from '../services/apiClient';
import type {
  AccountType,
  SectorId,
  SubscriptionInfo,
  TelegramSendResult,
  UserProfile,
} from '../types';

export interface RegisterPayload {
  role: AccountType;
  fullName: string;
  phone: string;
  governorate: string;
  residenceAddress: string;
  nationalId: string;
  sectorFocus: SectorId;
  password: string;
}

export interface RegisterResponse {
  token: string;
  user: UserProfile;
  subscription: SubscriptionInfo | null;
  totalUsers: number;
  telegramNotification: TelegramSendResult;
}

interface AuthContextValue {
  user: UserProfile | null;
  subscription: SubscriptionInfo | null;
  loadingSession: boolean;
  backendReachable: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<RegisterResponse>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  setSubscription: (sub: SubscriptionInfo | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [backendReachable, setBackendReachable] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setSubscription(null);
      setLoadingSession(false);
      return;
    }

    try {
      const res = await apiRequest<{
        user: UserProfile;
        subscription: SubscriptionInfo | null;
      }>('/auth/me');
      setUser(res.user);
      setSubscription(res.subscription);
      setBackendReachable(true);
    } catch (err) {
      const isNetwork =
        typeof err === 'object' &&
        err !== null &&
        'isNetworkError' in err &&
        Boolean((err as { isNetworkError?: boolean }).isNetworkError);

      if (isNetwork) {
        setBackendReachable(false);
      } else {
        setStoredToken(null);
        setUser(null);
        setSubscription(null);
      }
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = async (phone: string, password: string) => {
    const res = await apiRequest<{
      token: string;
      user: UserProfile;
      subscription: SubscriptionInfo | null;
    }>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { phone, password },
    });
    setStoredToken(res.token);
    setUser(res.user);
    setSubscription(res.subscription);
    setBackendReachable(true);
  };

  const register = async (payload: RegisterPayload): Promise<RegisterResponse> => {
    const res = await apiRequest<RegisterResponse>('/auth/register', {
      method: 'POST',
      auth: false,
      body: payload,
    });
    setStoredToken(res.token);
    setUser(res.user);
    setSubscription(res.subscription);
    setBackendReachable(true);
    return res;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setSubscription(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        subscription,
        loadingSession,
        backendReachable,
        login,
        register,
        logout,
        refreshSession,
        setSubscription,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

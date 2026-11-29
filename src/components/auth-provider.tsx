'use client';

import { API_URL, adminGet, getStoredToken, setStoredToken } from '@/lib/api';
import { permissionsForRole } from '@/lib/permissions';
import type { MeResponse, Role, SessionUser } from '@/lib/types';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface AuthContextValue {
  user: SessionUser | null;
  permissions: string[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<SessionUser | null>;
}

const AUTH_REQUEST_TIMEOUT_MS = 12_000;

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolvePermissions(user: SessionUser): Promise<string[]> {
  if (user.role === 'super_admin') return ['*'];
  try {
    const response = await adminGet<Role[]>('/api/v1/admin/roles');
    const role = response.data.find((item) => item.name === user.role);
    if (role) return role.permissions;
  } catch {
    // The role list requires roles.view. Fall back to the built-in defaults.
  }
  return permissionsForRole(user.role);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setPermissions([]);
    queryClient.clear();
  }, [queryClient]);

  const refresh = useCallback(async (): Promise<SessionUser | null> => {
    try {
      const response = await adminGet<MeResponse>('/api/v1/admin/me');
      setUser(response.data.user);
      setPermissions(response.data.permissions ?? (await resolvePermissions(response.data.user)));
      return response.data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    void refresh(); // eslint-disable-line react-hooks/set-state-in-effect
    const onUnauthorized = () => clearSession();
    window.addEventListener('primecare:unauthorized', onUnauthorized);
    return () => window.removeEventListener('primecare:unauthorized', onUnauthorized);
  }, [refresh, clearSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
      let response: Response;
      let data: { token?: string; message?: string } | null;
      try {
        response = await fetch(`${API_URL}/api/auth/sign-in/email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
          signal: controller.signal,
        });

        data = (await response.json().catch(() => null)) as {
          token?: string;
          message?: string;
        } | null;
      } catch {
        if (controller.signal.aborted) {
          throw new Error('Sign-in timed out. Check your connection and try again.');
        }
        throw new Error('Unable to reach the server. Check your connection and try again.');
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        throw new Error(
          data?.message || 'Sign-in failed. Check your email and password and try again.',
        );
      }

      const headerToken = response.headers.get('set-auth-token');
      const token = data?.token || headerToken;
      if (token) setStoredToken(token);

      const current = await refresh();
      if (!current) {
        clearSession();
        throw new Error('Your account signed in but is not allowed to use the admin panel.');
      }
      return current;
    },
    [refresh, clearSession],
  );

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_URL}/api/v1/admin/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: getStoredToken() ? { Authorization: `Bearer ${getStoredToken()}` } : undefined,
      });
    } catch {
      // The local session is cleared even if the server is unreachable.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, permissions, isLoading, login, logout, refresh }),
    [user, permissions, isLoading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

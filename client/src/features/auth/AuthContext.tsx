import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '@/types';
import { api, ApiError } from '@/services/api';
import { STORAGE_KEYS } from '@/lib/constants';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (emailOrMobile: string, password: string, role: 'landlord' | 'tenant') => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
}

interface RegisterData {
  name: string;
  email?: string;
  mobile: string;
  password: string;
  role: 'landlord' | 'tenant';
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      if (!token) {
        setUser(null);
        return;
      }

      const response = await api.get<User | { success: boolean; data: User }>('/auth/me');
      const userData = 'data' in response ? response.data : response;
      setUser(userData);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (emailOrMobile: string, password: string, role: 'landlord' | 'tenant') => {
    try {
      const rawResponse = await api.post<
        | { user: User; accessToken: string; refreshToken: string }
        | { success: boolean; data: { user: User; accessToken: string; refreshToken: string } }
      >(
        '/auth/login',
        { emailOrMobile, password, role }
      );
      const response = 'data' in rawResponse ? rawResponse.data : rawResponse;

      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.accessToken);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
      setUser(response.user);
      toast.success(`Welcome back, ${response.user.name}!`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw new Error('Login failed. Please try again.');
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const rawResponse = await api.post<
        | { user: User; accessToken: string; refreshToken: string }
        | { success: boolean; data: { user: User; accessToken: string; refreshToken: string } }
      >(
        '/auth/landlord/register',
        data
      );
      const response = 'data' in rawResponse ? rawResponse.data : rawResponse;

      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, response.accessToken);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
      setUser(response.user);
      toast.success('Account created successfully!');
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw new Error('Registration failed. Please try again.');
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    setUser(null);
    toast.success('Logged out successfully');
  };

  const updateUser = (userData: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Export a placeholder user for type safety in imports
export const user: User | null = null;
export function logout(): void {
  // This is a placeholder - actual logout is handled via useAuth()
}
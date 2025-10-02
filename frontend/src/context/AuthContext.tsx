'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authService, tokenUtils, userService, UserProfile } from '@/lib/api';
import { User, LoginCredentials, AuthResponse } from '@/types';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthResponse>;
  logout: () => void;
  updateUserProfile: (userData: Partial<UserProfile>) => void;
  refreshUserData: () => Promise<void>;
  updateAvatar: (avatarPath: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const isAuthenticated = !!user && tokenUtils.isTokenValid();

  // Função para buscar dados completos do usuário - COM FALLBACK
  const fetchUserData = useCallback(async (userId: number): Promise<UserProfile | null> => {
    try {
      const fullProfile = await userService.getFullProfile(userId);
      return fullProfile;
    } catch (error) {
      console.log('Perfil completo não disponível, usando dados básicos');
      return null; // Retorna null para usar fallback
    }
  }, []);

  // Função para atualizar dados do usuário
  const refreshUserData = useCallback(async () => {
  if (!user?.id) return;
  
  try {
    setIsLoading(true);
    // Buscar dados completos do backend
    const updatedUser = await userService.getFullProfile(user.id);
    
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    
    const updateEvent = new CustomEvent('userDataUpdated', {
      detail: { user: updatedUser, timestamp: Date.now() }
    });
    window.dispatchEvent(updateEvent);
  } catch (error) {
    console.error('Erro ao atualizar dados do usuário:', error);
  } finally {
    setIsLoading(false);
  }
}, [user?.id]);

  // Verificar autenticação ao carregar - SIMPLIFICADO
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = tokenUtils.getToken();
        const savedUser = localStorage.getItem('user');

        if (token && tokenUtils.isTokenValid() && savedUser) {
          const userData = JSON.parse(savedUser);
          setUser(userData); // Usar dados salvos diretamente
        }
      } catch (error) {
        console.error('Erro ao verificar autenticação:', error);
        tokenUtils.removeToken();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  // Escutar eventos de atualização de avatar
  useEffect(() => {
    const handleAvatarUpdate = async (e: Event) => {
      const customEvent = e as CustomEvent;
      if (user?.id) {
        await refreshUserData();
      }
    };

    window.addEventListener('avatarUpdated', handleAvatarUpdate);
    
    return () => {
      window.removeEventListener('avatarUpdated', handleAvatarUpdate);
    };
  }, [user?.id, refreshUserData]);

  // LOGIN SIMPLIFICADO - SEM REQUISIÇÕES EXTRAS
  const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  try {
    console.log('Fazendo login...');
    const response = await authService.login(credentials);
    console.log('Login response:', response);
    
    // Salvar token
    tokenUtils.setToken(response.access_token);
    
    // BUSCAR DADOS COMPLETOS DO BACKEND
    try {
      const fullProfile = await userService.getFullProfile(response.user.id);
      setUser(fullProfile);
      localStorage.setItem('user', JSON.stringify(fullProfile));
      console.log('Dados completos carregados:', fullProfile);
    } catch (error) {
      console.error('Erro ao buscar perfil completo, usando dados básicos');
      // Fallback para dados básicos
      const basicUserData: UserProfile = {
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.email.includes('admin') ? 'admin' : 'user',
        createdAt: new Date().toISOString(),
        // Campos vazios
        avatar: undefined,
        birthDate: undefined,
        cpf: undefined,
        phone: undefined,
        whatsapp: undefined,
        street: undefined,
        city: undefined,
        state: undefined,
        zipCode: undefined,
        department: undefined,
        position: undefined,
      };
      setUser(basicUserData);
      localStorage.setItem('user', JSON.stringify(basicUserData));
    }
    
    return response;
    
  } catch (error) {
    console.error('Erro no login AuthContext:', error);
    throw error;
  }
};

  const logout = () => {
    tokenUtils.removeToken();
    setUser(null);
    
    const logoutEvent = new CustomEvent('userLoggedOut', {
      detail: { timestamp: Date.now() }
    });
    window.dispatchEvent(logoutEvent);
    
    router.push('/');
  };

  const updateUserProfile = (userData: Partial<UserProfile>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      const updateEvent = new CustomEvent('userDataUpdated', {
        detail: { user: updatedUser, timestamp: Date.now() }
      });
      window.dispatchEvent(updateEvent);
    }
  };

  const updateAvatar = (avatarPath: string) => {
    if (user) {
      const updatedUser = { ...user, avatar: avatarPath };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      const avatarEvent = new CustomEvent('avatarUpdated', {
        detail: { avatarPath, timestamp: Date.now() }
      });
      window.dispatchEvent(avatarEvent);
      
      const updateEvent = new CustomEvent('userDataUpdated', {
        detail: { user: updatedUser, timestamp: Date.now() }
      });
      window.dispatchEvent(updateEvent);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    updateUserProfile,
    refreshUserData,
    updateAvatar,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}

export function useUserSync() {
  const { user, refreshUserData } = useAuth();
  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    const handleUserDataUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      setSyncVersion(prev => prev + 1);
    };

    window.addEventListener('userDataUpdated', handleUserDataUpdate);
    
    return () => {
      window.removeEventListener('userDataUpdated', handleUserDataUpdate);
    };
  }, []);

  return { user, refreshUserData, syncVersion };
}

export default AuthContext;
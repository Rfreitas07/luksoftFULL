// types/index.ts - INTERFACES CORRIGIDAS

export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  isFirstAccess?: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  avatar?: string;
  birthDate?: string;
  cpf?: string;
  phone?: string;
  whatsapp?: string;
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  department?: string;
  position?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  name: string;
}

// INTERFACE CORRIGIDA PARA RESPOSTA DE LOGIN
export interface AuthResponse {
  access_token: string;
  user: {
    id: number;
    email: string;
    name: string;
    isFirstAccess?: boolean;
  };
}

export interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
    status?: number;
  };
  message?: string;
}
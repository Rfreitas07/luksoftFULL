import axios from 'axios';
import { LoginCredentials, RegisterCredentials, User, AuthResponse } from '@/types';

// Configuração base da API
const API_BASE_URL = 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token automaticamente
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor para tratar erros de autenticação
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // ✅ Ignorar 401 da rota de login (erro esperado)
    const isLoginRoute = error.config?.url?.includes('/auth/login');
    
    if (error.response?.status === 401 && !isLoginRoute) {
      // Token expirado ou inválido (em rotas protegidas)
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// Interfaces existentes
export interface UserProfile {
  id: number;
  email: string;
  name: string;
  role: string;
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
  isActive?: boolean; 
  createdAt: string;
}

export interface UpdateProfileData {
  name?: string;
  email?: string;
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

export interface TimesheetStatistics {
  submitted: number;
  returned: number;
  rejected: number;
}

export interface TimesheetListItem {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  weekStart: string;
  weekEnd: string;
  totalMinutes: number;
  status: string;
  submittedAt?: Date;
  adminComment?: string;
}

export interface TimesheetDetails {
  userId: number;
  userName: string;
  userEmail: string;
  weekStart: string;
  weekEnd: string;
  weekStatus: string;
  adminComment?: string;
  data: Array<{
    date: string;
    projects: Record<string, number>;
  }>;
}

export interface AdminTimesheetAction {
  userId: number;
  weekStart: string;
  status: 'approved' | 'returned' | 'rejected';
  adminComment?: string;
}

// NOVAS INTERFACES PARA AUTENTICAÇÃO AVANÇADA
export interface ForgotPasswordResponse {
  message: string;
  resetToken: string;
  resetUrl: string;
  expiresAt: string;
}

export interface ResetPasswordData {
  token: string;
  newPassword: string;
}

export interface ChangePasswordData {
  currentPassword?: string;
  newPassword: string;
  targetUserId?: number;
  isFirstAccess?: boolean;
}

export interface SaveTimesheetData {
  date: string;
  projectName: string;
  minutes: number;
}

export interface WeekTimesheetData {
  weekStart: string;
  weekEnd: string;
  weekStatus?: 'draft' | 'submitted' | 'approved' | 'locked'; // ✅ tipos específicos
  adminComment?: string;
  data: Array<{
    date: string;
    projects: Record<string, number>;
  }>;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
}

// Serviços de Autenticação - ATUALIZADO
export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
async validateResetToken(token: string): Promise<{ message: string; email: string; valid: boolean }> {
  const response = await api.post('/auth/validate-reset-token', { token });
  return response.data;
},
  async register(data: RegisterCredentials): Promise<AuthResponse> {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  async getProfile(): Promise<User> {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  // NOVOS MÉTODOS PARA RECUPERAÇÃO E MUDANÇA DE SENHA
  async forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  async resetPassword(data: ResetPasswordData): Promise<{ message: string }> {
    const response = await api.post('/auth/reset-password', data);
    return response.data;
  },

  async changePassword(data: ChangePasswordData): Promise<{ message: string; isFirstAccess: boolean }> {
    const response = await api.post('/auth/change-password', data);
    return response.data;
  }
};

// Serviços de Usuários (mantidos inalterados)
export const userService = {
  async getProfile(): Promise<User> {
    const response = await api.get('/users/profile');
    return response.data;
  },

  async updateProfile(data: FormData): Promise<{
    message: string;
    avatarPath: string;
    user: User;
  }> {
    const response = await api.post('/users/upload-avatar', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getFullProfile(userId: number): Promise<UserProfile> {
    const response = await api.get(`/users/profile/${userId}`);
    return response.data;
  },

  async updateFullProfile(userId: number, data: UpdateProfileData): Promise<UserProfile> {
    const response = await api.put(`/users/profile/${userId}`, data);
    return response.data;
  },

  async uploadAvatar(data: FormData): Promise<{
    message: string;
    avatarPath: string;
    user: UserProfile;
  }> {
    const response = await api.post('/users/upload-avatar', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getAllUsers(): Promise<User[]> {
    const response = await api.get('/users');
    return response.data;
  },

  async createUser(data: Partial<User>): Promise<User> {
    const response = await api.post('/users', data);
    return response.data;
  },

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    const response = await api.put(`/users/${id}`, data);
    return response.data;
  },


async deleteUser(id: string): Promise<void> {
    await api.delete(`/users/${id}`);
  },

  async saveTimesheet(data: SaveTimesheetData): Promise<any> {
    const response = await api.put('/users/timesheet', data);
    return response.data;
  },

  async getWeekTimesheet(weekOffset = 0): Promise<WeekTimesheetData> {
    const response = await api.get(`/users/timesheet?weekOffset=${weekOffset}`);
    return response.data;
  },

  async updateWeekStatus(data: { weekStart: string; status: 'draft' | 'submitted' | 'approved' | 'locked' }): Promise<any> {
  const response = await api.post('/users/timesheet/week-status', data);
  return response.data;
}
};

// ==================== PROJECT SERVICE ====================
export const projectService = {
  // Listar todos os projetos
  async getProjects(): Promise<any[]> {
    const response = await api.get('/projects');
    return response.data;
  },

  // Listar apenas projetos ativos
  async getActiveProjects(): Promise<any[]> {
    const response = await api.get('/projects/active');
    return response.data;
  },

  // Buscar projeto por ID
  async getProject(id: number): Promise<any> {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  // Criar projeto (admin)
  async createProject(data: {
    name: string;
    description?: string;
    client?: string;
    code?: string;
    startDate?: string;
    endDate?: string;
    color?: string;
  }): Promise<any> {
    const response = await api.post('/projects', data);
    return response.data;
  },

  // Atualizar projeto (admin)
  async updateProject(id: number, data: {
    name?: string;
    description?: string;
    client?: string;
    code?: string;
    startDate?: string;
    endDate?: string;
    color?: string;
    isActive?: boolean;
  }): Promise<any> {
    const response = await api.patch(`/projects/${id}`, data);
    return response.data;
  },

  // Excluir projeto (admin)
  async deleteProject(id: number): Promise<void> {
    await api.delete(`/projects/${id}`);
  },

  // Ativar/desativar projeto (admin)
  async toggleActive(id: number): Promise<any> {
    const response = await api.patch(`/projects/${id}/toggle-active`);
    return response.data;
  },

  // Buscar usuários trabalhando no projeto (admin)
  async getUsersInProject(id: number): Promise<any[]> {
    const response = await api.get(`/projects/${id}/users`);
    return response.data;
  },

  // ==================== PROJETOS DO USUÁRIO POR SEMANA ====================

  // Buscar projetos da semana do usuário
  async getUserWeekProjects(weekStart: string): Promise<any[]> {
    const response = await api.get('/projects/user/week', {
      params: { weekStart }
    });
    return response.data;
  },

  // Definir projetos da semana (substitui todos)
  async setUserWeekProjects(weekStart: string, projectIds: number[]): Promise<any[]> {
    const response = await api.post('/projects/user/week', {
      weekStart,
      projectIds
    });
    return response.data;
  },

  // Adicionar projeto na semana
  async addProjectToWeek(projectId: number, weekStart: string): Promise<void> {
    await api.post('/projects/user/week/add', {
      projectId,
      weekStart
    });
  },

  // Remover projeto da semana
  async removeProjectFromWeek(projectId: number, weekStart: string): Promise<void> {
    await api.delete('/projects/user/week/remove', {
      data: { projectId, weekStart }
    });
  },
};
// Serviços de Admin
export const adminService = {
  async getAllUsers(page: number = 1, limit: number = 20): Promise<{
    users: UserProfile[];
    total: number;
    pages: number;
    currentPage: number;
  }> {
    const response = await api.get(`/admin/users?page=${page}&limit=${limit}`);
    return response.data;
  },

  async createUser(data: Partial<UserProfile>): Promise<UserProfile> {
    const response = await api.post('/admin/users', data);
    return response.data;
  },

  async updateUserRole(userId: number, role: 'admin' | 'user'): Promise<{ message: string }> {
    const response = await api.put(`/admin/users/${userId}/role`, { role });
    return response.data;
  },

  async updateUserStatus(userId: number, isActive: boolean): Promise<{ message: string }> {
    const response = await api.put(`/admin/users/${userId}/status`, { isActive });
    return response.data;
  },

  async resetUserPassword(userId: number): Promise<{ message: string }> {
    const response = await api.post(`/admin/users/${userId}/reset-password`);
    return response.data;
  },

  async getUserById(userId: number): Promise<UserProfile> {
    const response = await api.get(`/admin/users/${userId}`);
    return response.data;
  },

  async updateUser(userId: number, data: Partial<UserProfile>): Promise<UserProfile> {
    const response = await api.put(`/admin/users/${userId}`, data);
    return response.data;
  },
  // Métodos de Timesheet Admin
async getTimesheetStatistics(): Promise<TimesheetStatistics> {
  const response = await api.get('/admin/timesheets/statistics');
  return response.data;
},

async getTimesheetList(filters?: {
  status?: string;
  userId?: number;
  weekStart?: string;
}): Promise<TimesheetListItem[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.userId) params.append('userId', filters.userId.toString());
  if (filters?.weekStart) params.append('weekStart', filters.weekStart);
  
  const response = await api.get(`/admin/timesheets/list?${params.toString()}`);
  return response.data;
},

async getTimesheetDetails(userId: number, weekStart: string): Promise<TimesheetDetails> {
  const response = await api.get(`/admin/timesheets/${userId}/${weekStart}/details`);
  return response.data;
},

async timesheetAction(action: AdminTimesheetAction): Promise<{ success: boolean; message: string }> {
  const response = await api.post('/admin/timesheets/action', action);
  return response.data;
},

};
// Utilitários para formatação (mantidos inalterados)
export const formatUtils = {
  formatCPF(cpf: string): string {
    const cleaned = cpf.replace(/\D/g, '');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  },

  formatPhone(phone: string): string {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 11) {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length === 10) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return phone;
  },

  formatZipCode(zipCode: string): string {
    const cleaned = zipCode.replace(/\D/g, '');
    return cleaned.replace(/(\d{5})(\d{3})/, '$1-$2');
  },

  validateCPF(cpf: string): boolean {
    const cleaned = cpf.replace(/\D/g, '');
    return cleaned.length === 11;
  },

  validatePhone(phone: string): boolean {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10 && cleaned.length <= 11;
  },

  validateZipCode(zipCode: string): boolean {
    const cleaned = zipCode.replace(/\D/g, '');
    return cleaned.length === 8;
  },
};

// Utilitários de token (mantidos inalterados)
export const tokenUtils = {
  setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  },

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  },

  removeToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  },

  isTokenValid(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  },
};

export default api;
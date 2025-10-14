'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  User, 
  Clock, 
  Calendar, 
  BarChart3, 
  Settings,
  Edit
} from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth, useUserSync } from '@/context/AuthContext';
import { userService, projectService } from '@/lib/api';
import styles from './page.module.css';

interface WeekData {
  date: string;
  projects: Record<string, number>;
}

interface WeekTimesheet {
  weekStart: string;
  weekEnd: string;
  weekStatus?: string;
  data: WeekData[];
}

interface Project {
  id: number;
  name: string;
  isActive: boolean;
}

export default function UserDashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { syncVersion } = useUserSync();
  const router = useRouter();

  // Estados para os dados do timesheet
  const [horasHoje, setHorasHoje] = useState<number>(0);
  const [horasSemana, setHorasSemana] = useState<number>(0);
  const [projetosAtivos, setProjetosAtivos] = useState<number>(0);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    // Verificar se está autenticado
    if (!isLoading && !isAuthenticated) {
      router.push('/');
      return;
    }

    // Verificar se é usuário comum (não admin)
    if (!isLoading && user && user.role === 'admin') {
      router.push('/admin');
      return;
    }
  }, [isLoading, isAuthenticated, user, router]);

  // Carregar dados do timesheet
  useEffect(() => {
    const carregarDadosTimesheet = async () => {
      if (!user) return;

      try {
        setLoadingStats(true);

        // Carregar dados da semana atual (offset = 0)
        const [timesheetData, projectsData] = await Promise.all([
          userService.getWeekTimesheet(0),
          projectService.getProjects()
        ]);

        // Calcular horas de hoje
        const hoje = new Date().toISOString().split('T')[0];
        const dadosHoje = timesheetData.data.find((day: WeekData) => day.date === hoje);
        const minutosHoje = dadosHoje 
          ? Object.values(dadosHoje.projects).reduce((sum, min) => sum + min, 0)
          : 0;
        setHorasHoje(minutosHoje);

        // Calcular total de horas da semana
        const minutosSemana = timesheetData.data.reduce(
          (total: number, day: WeekData) => 
            total + Object.values(day.projects).reduce((sum, min) => sum + min, 0),
          0
        );
        setHorasSemana(minutosSemana);

        // Contar projetos ativos
        const projetosAtivosCount = projectsData.filter((p: Project) => p.isActive).length;
        setProjetosAtivos(projetosAtivosCount);

      } catch (error) {
        console.error('Erro ao carregar dados do timesheet:', error);
      } finally {
        setLoadingStats(false);
      }
    };

    carregarDadosTimesheet();
  }, [user]);

  const handleEditProfile = () => {
    router.push('/profile');
  };

  const getAvatarUrl = () => {
    if (!user?.avatar) return null;
    if (user.avatar.startsWith('http')) return user.avatar;
    return `http://localhost:3000${user.avatar}`;
  };

  const formatMinutes = (minutes: number): string => {
    if (minutes === 0) return '0h';
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (hours > 0 && remainingMinutes > 0) {
      return `${hours}h${remainingMinutes}min`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${remainingMinutes}min`;
    }
  };

  // Loading state
  if (isLoading || !user) {
    return (
      <DashboardLayout userRole="user">
        <div className={styles.loading}>Carregando...</div>
      </DashboardLayout>
    );
  }

  // Se não for usuário comum, não renderizar
  if (user.role === 'admin') {
    return null;
  }

  return (
    <DashboardLayout userRole="user">
      <div className={styles.container}>
        {/* Header da Dashboard */}
        <div className={styles.header}>
          <div className={styles.welcome}>
            <h1>Bem-vindo(a), {user.name}!</h1>
            <p>Aqui está um resumo das suas atividades!</p>
          </div>
        </div>
 
        {/* Cards de estatísticas */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Clock size={24} />
            </div>
            <div className={styles.statContent}>
              <h3>Horas Hoje</h3>
              <p className={styles.statValue}>
                {loadingStats ? 'Carregando...' : formatMinutes(horasHoje)}
              </p>
              <small>Meta: 8h</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Calendar size={24} />
            </div>
            <div className={styles.statContent}>
              <h3>Horas Semana</h3>
              <p className={styles.statValue}>
                {loadingStats ? 'Carregando...' : formatMinutes(horasSemana)}
              </p>
              <small>Meta: 40h</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <BarChart3 size={24} />
            </div>
            <div className={styles.statContent}>
              <h3>Projetos Ativos</h3>
              <p className={styles.statValue}>
                {loadingStats ? '...' : projetosAtivos}
              </p>
              <small>Disponíveis</small>
            </div>
          </div>
        </div>

        {/* Seção do Perfil - Apenas visualização */}
        <div className={styles.profileSection}>
          <div className={styles.sectionHeader}>
            <h2>Meu Perfil</h2>
            <button onClick={handleEditProfile} className={styles.editButton}>
              <Edit size={10} />
              Editar
            </button>
          </div>

          <div className={styles.profileCard}>
            {/* Avatar - Apenas visualização */}
            <div className={styles.avatarSection}>
              <div className={styles.avatar}>
                {getAvatarUrl() ? (
                  <img 
                    key={`avatar-dashboard-${syncVersion}`}
                    src={getAvatarUrl()!} 
                    alt="Avatar" 
                    className={styles.avatarImage}
                  />
                ) : (
                  <User size={40} />
                )}
              </div>
            </div>

            {/* Informações - Apenas visualização */}
            <div className={styles.profileInfo}>
              <div className={styles.profileRow}>
                <label>Nome Completo:</label>
                <div>{user.name}</div>
              </div>

              <div className={styles.profileRow}>
                <label>Email:</label>
                <div>{user.email}</div>
              </div>

              <div className={styles.profileRow}>
                <label>Telefone:</label>
                <div>{user.phone || 'Não informado'}</div>
              </div>

              <div className={styles.profileRow}>
                <label>Departamento:</label>
                <div>{user.department || 'Não informado'}</div>
              </div>

              <div className={styles.profileRow}>
                <label>Cargo:</label>
                <div>{user.position || 'Não informado'}</div>
              </div>

              {/* Informações adicionais do perfil completo */}
              {user.city && user.state && (
                <div className={styles.profileRow}>
                  <label>Localização:</label>
                  <div>{user.city}, {user.state}</div>
                </div>
              )}

              {user.birthDate && (
                <div className={styles.profileRow}>
                  <label>Data de Nascimento:</label>
                  <div>{new Date(user.birthDate).toLocaleDateString('pt-BR')}</div>
                </div>
              )}

              {user.whatsapp && (
                <div className={styles.profileRow}>
                  <label>WhatsApp:</label>
                  <div>{user.whatsapp}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Seção de Ações Rápidas */}
        <div className={styles.quickActions}>
          <h2>Ações Rápidas</h2>
          <div className={styles.actionsGrid}>
            
            <button 
              className={styles.actionCard}
              onClick={() => router.push('/timesheet')}
            >
              <Clock size={25} />
              <div>Timesheet</div>
            </button>
            
            <button className={styles.actionCard}>
              <Calendar size={25} />
              <div>Ver Relatório Semanal</div>
            </button>
            
            <button className={styles.actionCard}>
              <Settings size={25} />
              <div>Configurações</div>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
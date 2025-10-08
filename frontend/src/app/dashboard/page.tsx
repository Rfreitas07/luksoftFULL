'use client';

import { useEffect } from 'react';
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
import styles from './page.module.css';

export default function UserDashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { syncVersion } = useUserSync(); // Para sincronização automática
  const router = useRouter();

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

  const handleEditProfile = () => {
    router.push('/profile');
  };

  const getAvatarUrl = () => {
    if (!user?.avatar) return null;
    if (user.avatar.startsWith('http')) return user.avatar;
    return `http://localhost:3000${user.avatar}`;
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
              <p className={styles.statValue}>8h 30min</p>
              <small>Meta: 8h</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <Calendar size={24} />
            </div>
            <div className={styles.statContent}>
              <h3>Horas Semana</h3>
              <p className={styles.statValue}>42h 15min</p>
              <small>Meta: 40h</small>
            </div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <BarChart3 size={24} />
            </div>
            <div className={styles.statContent}>
              <h3>Projetos Ativos</h3>
              <p className={styles.statValue}>3</p>
              <small>Em andamento</small>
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
                    key={`avatar-dashboard-${syncVersion}`} // Usar syncVersion para sincronização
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
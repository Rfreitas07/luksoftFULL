'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, Shield, Activity, ClipboardList } from 'lucide-react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { adminService } from '@/lib/api';
import styles from './page.module.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    admins: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/');
      return;
    }

    const user = JSON.parse(userData);
    if (user.role !== 'admin') {
      router.push('/dashboard');
      return;
    }

    loadStats();
  }, [router]);

  const loadStats = async () => {
    try {
      const response = await adminService.getAllUsers(1, 1000);
      setStats({
        totalUsers: response.total,
        activeUsers: response.users.filter(u => u.isActive).length,
        admins: response.users.filter(u => u.role === 'admin').length,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Painel Administrativo</h1>
            <p>Visão geral e gestão do sistema</p>
          </div>
        </div>

        {isLoading ? (
          <div className={styles.loading}>Carregando...</div>
        ) : (
          <>
            {/* Estatísticas */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <Users size={24} />
                </div>
                <div>
                  <h3>Total de Usuários</h3>
                  <p className={styles.statValue}>{stats.totalUsers}</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <Activity size={24} />
                </div>
                <div>
                  <h3>Usuários Ativos</h3>
                  <p className={styles.statValue}>{stats.activeUsers}</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <Shield size={24} />
                </div>
                <div>
                  <h3>Administradores</h3>
                  <p className={styles.statValue}>{stats.admins}</p>
                </div>
              </div>
            </div>

            {/* Ações Rápidas */}
            <div className={styles.quickActions}>
              <h2>Ações Rápidas</h2>
              <div className={styles.actionsGrid}>
                <button 
                  onClick={() => router.push('/admin/users')}
                  className={styles.actionCard}
                >
                  <Users size={40} />
                  <h3>Gerenciar Usuários</h3>
                  <p>Ver, editar e gerenciar todos os usuários do sistema</p>
                </button>

                <button 
                  onClick={() => router.push('/admin/users/new')}
                  className={styles.actionCard}
                >
                  <UserPlus size={40} />
                  <h3>Cadastrar Usuário</h3>
                  <p>Adicionar novo usuário ao sistema</p>
                </button>

                <button 
                  onClick={() => router.push('/admin/timesheets')}
                  className={styles.actionCard}
                >
                  <ClipboardList size={40} />
                  <h3>Registros de Ponto</h3>
                  <p>Visualizar e aprovar timesheets dos usuários</p>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminService, UserProfile } from '@/lib/api';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { 
  Search, 
  Plus, 
  Edit, 
  Key, 
  Power, 
  Shield,
  ChevronLeft,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import styles from './page.module.css';

export default function AdminUsersPage() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [error, setError] = useState('');

  // Verificar se é admin
  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router]);

  // Carregar usuários
  useEffect(() => {
    loadUsers();
  }, [currentPage]);

  // Filtrar usuários localmente
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = users.filter(u => 
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.department?.toLowerCase().includes(query) ||
        u.position?.toLowerCase().includes(query)
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const loadUsers = async () => {
    try {
      setIsLoadingUsers(true);
      setError('');
      const response = await adminService.getAllUsers(currentPage, 20);
      setUsers(response.users);
      setFilteredUsers(response.users);
      setTotalPages(response.pages);
    } catch (error: any) {
      setError(error.response?.data?.message || 'Erro ao carregar usuários');
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
  };

  const handleEdit = (userId: number) => {
    router.push(`/admin/users/${userId}`);
  };

  const handleToggleRole = async (userId: number, currentRole: string) => {
    if (!confirm(`Alterar role do usuário para ${currentRole === 'admin' ? 'user' : 'admin'}?`)) {
      return;
    }

    try {
      const newRole = currentRole === 'admin' ? 'user' : 'admin';
      await adminService.updateUserRole(userId, newRole);
      loadUsers();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Erro ao alterar role');
    }
  };

  const handleToggleStatus = async (userId: number, currentStatus: boolean | undefined) => {
  const status = currentStatus ?? false; // Valor padrão se undefined
  
  if (!confirm(`${status ? 'Desativar' : 'Ativar'} este usuário?`)) {
    return;
  }

  try {
    await adminService.updateUserStatus(userId, !status);
    loadUsers();
  } catch (error: any) {
    alert(error.response?.data?.message || 'Erro ao alterar status');
  }
};

  const handleResetPassword = async (userId: number, userName: string) => {
    if (!confirm(`Resetar senha de ${userName} para "123456"?`)) {
      return;
    }

    try {
      await adminService.resetUserPassword(userId);
      alert('Senha resetada com sucesso!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Erro ao resetar senha');
    }
  };

  if (isLoading || !user) {
    return (
      <DashboardLayout userRole="admin">
        <div className={styles.loading}>Carregando...</div>
      </DashboardLayout>
    );
  }

  if (user.role !== 'admin') {
    return null;
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
  <div>
    <h1>Gestão de Usuários</h1>
    <p>Gerencie todos os usuários do sistema</p>
  </div>
  <div className={styles.headerButtons}>
    <button 
      onClick={() => router.push('/admin')}
      className={styles.backButton}
    >
      <ArrowLeft size={20} />
      Voltar
    </button>
    <button 
      onClick={() => router.push('/admin/users/new')}
      className={styles.createButton}
    >
      <Plus size={20} />
      Novo Usuário
    </button>
  </div>
</div>

        {/* Busca */}
        <div className={styles.searchBar}>
          <Search size={20} />
          <input
            type="text"
            placeholder="Buscar por nome, email, cargo ou departamento..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        {error && (
          <div className={styles.error}>{error}</div>
        )}

        {/* Tabela */}
        {isLoadingUsers ? (
          <div className={styles.loading}>Carregando usuários...</div>
        ) : (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Cargo</th>
                    <th>Departamento</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className={styles.userCell}>
  <div className={styles.avatar}>
    {user.avatar ? (
      <img 
        src={user.avatar.startsWith('http') ? user.avatar : `http://localhost:3000${user.avatar}`} 
        alt={user.name}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
          e.currentTarget.parentElement!.innerHTML = `<span>${user.name.charAt(0).toUpperCase()}</span>`;
        }}
      />
    ) : (
      <span>{user.name.charAt(0).toUpperCase()}</span>
    )}
  </div>
  <span>{user.name}</span>
</div>
                      </td>
                      <td>{user.email}</td>
                      <td>{user.position || '-'}</td>
                      <td>{user.department || '-'}</td>
                      <td>
                        <span className={`${styles.badge} ${styles[user.role]}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>
                       <span className={`${styles.badge} ${(user.isActive ?? false) ? styles.active : styles.inactive}`}>
  {(user.isActive ?? false) ? 'Ativo' : 'Inativo'}
</span>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <button
                            onClick={() => handleEdit(user.id)}
                            className={styles.actionButton}
                            title="Editar"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleToggleRole(user.id, user.role)}
                            className={styles.actionButton}
                            title="Alterar Role"
                          >
                            <Shield size={16} />
                          </button>
                          <button
                            onClick={() => handleResetPassword(user.id, user.name)}
                            className={styles.actionButton}
                            title="Resetar Senha"
                          >
                            <Key size={16} />
                          </button>
                          <button
  onClick={() => handleToggleStatus(user.id, user.isActive ?? false)}
  className={`${styles.actionButton} ${!(user.isActive ?? false) ? styles.activateBtn : ''}`}
  title={(user.isActive ?? false) ? 'Desativar' : 'Ativar'}
>
  <Power size={16} />
</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginação */}
            {totalPages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={styles.pageButton}
                >
                  <ChevronLeft size={20} />
                  Anterior
                </button>
                
                <span className={styles.pageInfo}>
                  Página {currentPage} de {totalPages}
                </span>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className={styles.pageButton}
                >
                  Próxima
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
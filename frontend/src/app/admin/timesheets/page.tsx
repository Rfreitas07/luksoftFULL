'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { adminService, TimesheetStatistics, TimesheetListItem } from '@/lib/api';
import styles from './timesheets.module.css';
import { Clock, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';

interface UserTimesheetSummary {
  userId: number;
  userName: string;
  userEmail: string;
  totalWeeks: number;
  lastSubmissionDate: string;
  pendingCount: number;
  approvedCount: number;
  returnedCount: number;
  rejectedCount: number;
}

export default function AdminTimesheetsPage() {
  const router = useRouter();
  const [statistics, setStatistics] = useState<TimesheetStatistics | null>(null);
  const [timesheets, setTimesheets] = useState<TimesheetListItem[]>([]);
  const [userSummaries, setUserSummaries] = useState<UserTimesheetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filtros
  const [statusFilter, setStatusFilter] = useState<string>('');
const [userNameFilter, setUserNameFilter] = useState<string>(''); // 🆕 Nome
const [userEmailFilter, setUserEmailFilter] = useState<string>(''); // 🆕 Email
const [dateFromFilter, setDateFromFilter] = useState<string>(''); // 🆕 Data inicial
const [dateToFilter, setDateToFilter] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  // Resetar para página 1 quando filtros mudarem
  useEffect(() => {
  setCurrentPage(1);
}, [userNameFilter, userEmailFilter, dateFromFilter, dateToFilter]); // 🆕 Novos filtros
  const groupTimesheetsByUser = (timesheetsList: TimesheetListItem[]): UserTimesheetSummary[] => {
  const userMap = new Map<number, UserTimesheetSummary>();
const submittedTimesheets = timesheetsList.filter(ts => ts.status === 'submitted');
  timesheetsList.forEach(timesheet => {
    if (!userMap.has(timesheet.userId)) {
      userMap.set(timesheet.userId, {
        userId: timesheet.userId,
        userName: timesheet.userName,
        userEmail: timesheet.userEmail,
        totalWeeks: 0,
        lastSubmissionDate: timesheet.submittedAt 
          ? new Date(timesheet.submittedAt).toISOString() 
          : timesheet.weekStart,
        pendingCount: 0,
        approvedCount: 0,
        returnedCount: 0,
        rejectedCount: 0,
      });
    }

    const userSummary = userMap.get(timesheet.userId)!;
    userSummary.totalWeeks++;

    // Atualizar com a data de envio MAIS RECENTE
    const currentSubmittedAt = timesheet.submittedAt 
      ? new Date(timesheet.submittedAt).toISOString()
      : timesheet.weekStart;
      
    if (currentSubmittedAt > userSummary.lastSubmissionDate) {
      userSummary.lastSubmissionDate = currentSubmittedAt;
    }

   
     userSummary.pendingCount++;
   
  });

  return Array.from(userMap.values());
};
  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, timesheetsData] = await Promise.all([
        adminService.getTimesheetStatistics(),
        adminService.getTimesheetList({ status: 'submitted' })
      ]);
      console.log('📊 Dados recebidos:', timesheetsData);
      setStatistics(statsData);
      setTimesheets(timesheetsData);
      setUserSummaries(groupTimesheetsByUser(timesheetsData));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar dados');
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  };

 const handleFilter = async () => {
  try {
    setLoading(true);
    
    // Buscar TODOS os timesheets sem filtro de status se houver filtro de período
    const filters: any = {};
    
    // Se NÃO tiver filtro de período, mantém o filtro de submitted
    if (!dateFromFilter && !dateToFilter) {
      filters.status = 'submitted';
    }

    const data = await adminService.getTimesheetList(filters);
    
    // 🆕 Aplicar filtros no frontend
    let filtered = data;
    
    // Filtro por nome (case-insensitive, busca parcial)
    if (userNameFilter) {
      filtered = filtered.filter(ts => 
        ts.userName.toLowerCase().includes(userNameFilter.toLowerCase())
      );
    }
    
    // Filtro por email (case-insensitive, busca parcial)
    if (userEmailFilter) {
      filtered = filtered.filter(ts => 
        ts.userEmail.toLowerCase().includes(userEmailFilter.toLowerCase())
      );
    }
    
    // Filtro por período de datas
    if (dateFromFilter) {
      filtered = filtered.filter(ts => ts.weekStart >= dateFromFilter);
    }
    
    if (dateToFilter) {
      filtered = filtered.filter(ts => ts.weekStart <= dateToFilter);
    }
    
    setTimesheets(filtered);
    setUserSummaries(groupTimesheetsByUser(filtered));
  } catch (err: any) {
    setError(err.response?.data?.message || 'Erro ao filtrar');
  } finally {
    setLoading(false);
  }
};

  const clearFilters = () => {
  setStatusFilter('');
  setUserNameFilter('');
  setUserEmailFilter('');
  setDateFromFilter('');
  setDateToFilter('');
  loadData(); // Volta a mostrar apenas submitted
};

 const formatDate = (dateStr: string): string => {
  try {
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
};

  const handleViewDetails = (userId: number) => {
    router.push(`/admin/timesheets/${userId}`);
  };

  // Calcular dados paginados
  const totalPages = Math.ceil(userSummaries.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = userSummaries.slice(startIndex, endIndex);

  if (loading && !statistics) {
    return (
      <DashboardLayout userRole="admin">
        <div className={styles.loading}>Carregando...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Gestão de Registros de Ponto</h1>
        </div>

        {error && (
          <div className={styles.error}>
            {error}
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        {/* Cards de Estatísticas */}
        {statistics && (
          <div className={styles.statsGrid}>
            <div className={styles.statsCard}>
              <div className={styles.statsIcon}>
                <Clock />
              </div>
              <div className={styles.statsContent}>
                <div className={styles.statsValue}>{statistics.submitted}</div>
                <div className={styles.statsLabel}>Pendentes de Aprovação</div>
              </div>
            </div>

            <div className={styles.statsCard}>
              <div className={styles.statsIcon}>
                <RotateCcw />
              </div>
              <div className={styles.statsContent}>
                <div className={styles.statsValue}>{statistics.returned}</div>
                <div className={styles.statsLabel}>Devolvidas para Revisão</div>
              </div>
            </div>

            <div className={styles.statsCard}>
              <div className={styles.statsIcon}>
                <X />
              </div>
              <div className={styles.statsContent}>
                <div className={styles.statsValue}>{statistics.rejected}</div>
                <div className={styles.statsLabel}>Reprovadas</div>
              </div>
            </div>
          </div>
        )}

        {/* Filtros */}
<div className={styles.filtersCard}>
  <h3>Filtros de Busca</h3>
  <div className={styles.filtersGrid}>
    <div className={styles.filterGroup}>
      <label>Nome do Usuário</label>
      <input
        type="text"
        placeholder="Digite o nome"
        value={userNameFilter}
        onChange={(e) => setUserNameFilter(e.target.value)}
      />
    </div>

    <div className={styles.filterGroup}>
      <label>Email do Usuário</label>
      <input
        type="email"
        placeholder="Digite o email"
        value={userEmailFilter}
        onChange={(e) => setUserEmailFilter(e.target.value)}
      />
    </div>

    <div className={styles.filterGroup}>
      <label>Período - De</label>
      <input
        type="date"
        value={dateFromFilter}
        onChange={(e) => setDateFromFilter(e.target.value)}
      />
    </div>

    <div className={styles.filterGroup}>
      <label>Período - Até</label>
      <input
        type="date"
        value={dateToFilter}
        onChange={(e) => setDateToFilter(e.target.value)}
      />
    </div>

    <div className={styles.filterActions}>
      <button onClick={handleFilter} className={styles.btnFilter}>
        Filtrar
      </button>
      <button onClick={clearFilters} className={styles.btnClear}>
        Limpar
      </button>
    </div>
  </div>
</div>

        {/* Tabela de Usuários */}
        <div className={styles.tableCard}>
          <h3>Usuários ({userSummaries.length})</h3>
          
          {currentUsers.length === 0 ? (
            <div className={styles.emptyState}>
              Nenhum usuário encontrado com os filtros aplicados.
            </div>
          ) : (
            <>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Usuário</th>
                      <th>Semanas Enviadas</th>
                      <th>Último Envio</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentUsers.map((user) => (
                      <tr key={user.userId}>
                        <td>{user.userId}</td>
                        <td>
                          <div className={styles.userInfo}>
                            <div className={styles.userName}>{user.userName}</div>
                            <div className={styles.userEmail}>{user.userEmail}</div>
                          </div>
                        </td>
                        <td className={styles.weeksCount}>
                          {user.totalWeeks} {user.totalWeeks === 1 ? 'semana' : 'semanas'}
                        </td>
                        <td>{formatDate(user.lastSubmissionDate)}</td>
                        <td>
                          <button
                            onClick={() => handleViewDetails(user.userId)}
                            className={styles.btnView}
                          >
                            Ver Detalhes
                          </button>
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
      </div>
    </DashboardLayout>
  );
}
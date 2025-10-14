'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { adminService, TimesheetDetails } from '@/lib/api';
import styles from './details.module.css';

export default function UserTimesheetsDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const userId = Number(params.userId);

  const [allWeeksDetails, setAllWeeksDetails] = useState<TimesheetDetails[]>([]);
  const [filteredWeeks, setFilteredWeeks] = useState<TimesheetDetails[]>([]);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);

  // 🆕 Filtros com seleção múltipla de status
  const [statusFilters, setStatusFilters] = useState<string[]>(['submitted']); // Padrão: apenas submitted
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');

  // Comentários por semana
  const [comments, setComments] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAllWeeksDetails();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [statusFilters, dateFromFilter, dateToFilter, allWeeksDetails]);

  const loadAllWeeksDetails = async () => {
  try {
    setLoading(true);
    
    // 🆕 Buscar dados do usuário E todos os timesheets (sem filtro de status)
    const [userData, timesheetsList] = await Promise.all([
      adminService.getUserById(userId),
      adminService.getTimesheetList({ userId }) // Todos os status do usuário
    ]);
    
    // 🆕 Setar dados do usuário primeiro
    setUserName(userData.name);
    setUserEmail(userData.email);
    
    // Se não tiver nenhum timesheet
    if (timesheetsList.length === 0) {
      setAllWeeksDetails([]);
      return;
    }
    
    // Buscar detalhes de cada semana
    const detailsPromises = timesheetsList.map(ts => 
      adminService.getTimesheetDetails(userId, ts.weekStart)
    );
    
    const allDetails = await Promise.all(detailsPromises);
    allDetails.sort((a, b) => b.weekStart.localeCompare(a.weekStart));
    
    setAllWeeksDetails(allDetails);
    
    // Inicializa comentários
    const initialComments: Record<string, string> = {};
    allDetails.forEach(week => {
      initialComments[week.weekStart] = week.adminComment || '';
    });
    setComments(initialComments);
    
  } catch (err: any) {
    setError(err.response?.data?.message || 'Erro ao carregar detalhes');
    console.error('Erro:', err);
  } finally {
    setLoading(false);
  }
};




  // 🆕 Alternar seleção de status (checkbox)
  const toggleStatusFilter = (status: string) => {
    setStatusFilters(prev => {
      if (prev.includes(status)) {
        return prev.filter(s => s !== status);
      } else {
        return [...prev, status];
      }
    });
  };

  const applyFilters = () => {
    let filtered = [...allWeeksDetails];

    // 🆕 Filtro de status múltiplo
    if (statusFilters.length > 0) {
      filtered = filtered.filter(week => statusFilters.includes(week.weekStatus));
    }

    if (dateFromFilter) {
      filtered = filtered.filter(week => week.weekStart >= dateFromFilter);
    }

    if (dateToFilter) {
      filtered = filtered.filter(week => week.weekStart <= dateToFilter);
    }

    setFilteredWeeks(filtered);
  };

  const clearFilters = () => {
    setStatusFilters(['submitted']); // 🆕 Volta ao padrão
    setDateFromFilter('');
    setDateToFilter('');
  };

  const handleAction = async (
    weekStart: string, 
    status: 'approved' | 'returned' | 'rejected'
  ) => {
    const comment = comments[weekStart] || '';

    if ((status === 'returned' || status === 'rejected') && !comment.trim()) {
      setError('Comentário obrigatório para devolver ou reprovar timesheet');
      return;
    }

    try {
      setProcessing(weekStart);
      setError('');

      await adminService.timesheetAction({
        userId,
        weekStart,
        status,
        adminComment: comment.trim() || undefined
      });

      alert(`Timesheet ${status === 'approved' ? 'aprovado' : status === 'returned' ? 'devolvido' : 'reprovado'} com sucesso!`);
      
      await loadAllWeeksDetails();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao processar ação');
      console.error('Erro:', err);
    } finally {
      setProcessing(null);
    }
  };

  const formatMinutes = (minutes: number): string => {
    if (minutes === 0) return '0h';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (mins === 0) return `${hours}h`;
    return `${hours}h${mins}min`;
  };

 const formatDate = (dateStr: string): string => {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  } catch {
    return dateStr;
  }
};

const getDayName = (dateStr: string): string => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return days[date.getDay()];
};

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      submitted: { label: 'Pendente', className: styles.statusSubmitted },
      returned: { label: 'Devolvida', className: styles.statusReturned },
      rejected: { label: 'Reprovada', className: styles.statusRejected },
      approved: { label: 'Aprovada', className: styles.statusApproved },
      draft: { label: 'Rascunho', className: styles.statusDraft },
    };

    const badge = badges[status] || { label: status, className: '' };
    return <span className={`${styles.statusBadge} ${badge.className}`}>{badge.label}</span>;
  };

  const getTotalHours = (week: TimesheetDetails): number => {
    return week.data.reduce((total, day) => 
      total + Object.values(day.projects).reduce((sum, minutes) => sum + minutes, 0), 0
    );
  };

  const getUniqueProjects = (week: TimesheetDetails): string[] => {
    const projectsSet = new Set<string>();
    week.data.forEach(day => {
      Object.keys(day.projects).forEach(project => projectsSet.add(project));
    });
    return Array.from(projectsSet);
  };

  if (loading) {
    return (
      <DashboardLayout userRole="admin">
        <div className={styles.loading}>Carregando detalhes de todas as semanas...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Detalhes dos Registros de {userName}</h1>
          <button onClick={() => router.push('/admin/timesheets')} className={styles.btnBack}>
            ← Voltar para Gestão
          </button>
        </div>

        {error && (
          <div className={styles.error}>
            {error}
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        <div className={styles.infoCard}>
          <div className={styles.infoRow}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Usuário:</span>
              <span className={styles.infoValue}>{userName}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Email:</span>
              <span className={styles.infoValue}>{userEmail}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Total de Semanas:</span>
              <span className={styles.infoValueBold}>{allWeeksDetails.length}</span>
            </div>
          </div>
        </div>

        {/* 🆕 Filtros com checkboxes múltiplos */}
        <div className={styles.filtersCard}>
          <h3>Filtros</h3>
          
          {/* Filtro de Status com Checkboxes */}
          <div className={styles.filterSection}>
            <label className={styles.filterLabel}>Status:</label>
            <div className={styles.checkboxGroup}>
              {[
                { value: 'submitted', label: 'Pendente' },
                { value: 'draft', label: 'Rascunho' },
                { value: 'returned', label: 'Devolvida' },
                { value: 'rejected', label: 'Reprovada' },
                { value: 'approved', label: 'Aprovada' },
              ].map(status => (
                <label key={status.value} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={statusFilters.includes(status.value)}
                    onChange={() => toggleStatusFilter(status.value)}
                  />
                  {status.label}
                </label>
              ))}
            </div>
          </div>

          <div className={styles.filtersGrid}>
            <div className={styles.filterGroup}>
              <label>Data Inicial</label>
              <input
                type="date"
                value={dateFromFilter}
                onChange={(e) => setDateFromFilter(e.target.value)}
              />
            </div>

            <div className={styles.filterGroup}>
              <label>Data Final</label>
              <input
                type="date"
                value={dateToFilter}
                onChange={(e) => setDateToFilter(e.target.value)}
              />
            </div>

            <div className={styles.filterActions}>
              <button onClick={clearFilters} className={styles.btnClear}>
                Limpar Filtros
              </button>
            </div>
          </div>
        </div>

        {filteredWeeks.length === 0 ? (
          <div className={styles.emptyState}>
            {allWeeksDetails.length === 0 
              ? 'Este usuário ainda não enviou nenhum timesheet.'
              : 'Nenhuma semana encontrada com os filtros aplicados.'}
          </div>
        ) : (
          filteredWeeks.map((week) => {
            const projects = getUniqueProjects(week);
            const totalHours = getTotalHours(week);

            return (
              <div key={week.weekStart} className={styles.weekSection}>
                <div className={styles.weekHeader}>
                  <div className={styles.weekInfo}>
                    <h3>
                      Semana: {formatDate(week.weekStart)} - {formatDate(week.weekEnd)}
                    </h3>
                    <div className={styles.weekMeta}>
                      <span>Status: {getStatusBadge(week.weekStatus)}</span>
                      <span className={styles.weekTotal}>
                        Total: <strong>{formatMinutes(totalHours)}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.tableCard}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Projeto</th>
                        {week.data.map((day) => (
                          <th key={day.date}>
                            <div>{getDayName(day.date)}</div>
                            <div className={styles.dateSmall}>{formatDate(day.date)}</div>
                          </th>
                        ))}
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((project) => (
                        <tr key={project}>
                          <td className={styles.projectName}>{project}</td>
                          {week.data.map((day) => (
                            <td key={day.date} className={styles.hours}>
                              {formatMinutes(day.projects[project] || 0)}
                            </td>
                          ))}
                          <td className={styles.totalCell}>
                            {formatMinutes(
                              week.data.reduce((total, day) => 
                                total + (day.projects[project] || 0), 0
                              )
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr className={styles.totalRow}>
                        <td>Total</td>
                        {week.data.map((day) => (
                          <td key={day.date} className={styles.totalCell}>
                            {formatMinutes(
                              Object.values(day.projects).reduce((sum, minutes) => sum + minutes, 0)
                            )}
                          </td>
                        ))}
                        <td className={styles.grandTotal}>
                          {formatMinutes(totalHours)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {week.adminComment && week.weekStatus !== 'submitted' && (
                  <div className={styles.previousComment}>
                    <h4>Comentário do admin:</h4>
                    <p>{week.adminComment}</p>
                  </div>
                )}

                {week.weekStatus === 'submitted' && (
                  <div className={styles.actionsCard}>                 
                    <div className={styles.commentBox}>
                      <label>Comentário (obrigatório para devolver/reprovar):</label>
                      <textarea
                        value={comments[week.weekStart] || ''}
                        onChange={(e) => setComments({
                          ...comments,
                          [week.weekStart]: e.target.value
                        })}
                        placeholder="Adicione um comentário..."
                        rows={3}
                        disabled={processing === week.weekStart}
                      />
                    </div>

                    <div className={styles.actionButtons}>
  <button
    onClick={() => handleAction(week.weekStart, 'approved')}
    className={styles.btnApprove}
    disabled={processing !== null}
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5"/>
    </svg>
    Aprovar
  </button>
  
  <button
    onClick={() => handleAction(week.weekStart, 'returned')}
    className={styles.btnReturn}
    disabled={processing !== null}
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"/>
    </svg>
    Devolver
  </button>
  
  <button
    onClick={() => handleAction(week.weekStart, 'rejected')}
    className={styles.btnReject}
    disabled={processing !== null}
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
    Reprovar
  </button>
</div>
                  </div>
                )}

                {week.weekStatus === 'approved' && (
                  <div className={styles.infoMessage}>
                    Esta semana foi aprovada e está bloqueada.
                  </div>
                )}

                {week.weekStatus === 'returned' && (
                  <div className={styles.warningMessage}>
                    Esta semana foi devolvida para revisão.
                  </div>
                )}

                {week.weekStatus === 'rejected' && (
                  <div className={styles.errorMessage}>
                    Esta semana foi reprovada.
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
}
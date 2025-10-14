'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { userService, projectService } from '@/lib/api';
import styles from './timesheet.module.css';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Briefcase } from 'lucide-react';
import ManageWeekProjectsModal from '@/components/ManageWeekProjectsModal';

interface Project {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
}

interface WeekData {
  date: string;
  projects: Record<string, number>;
}

interface WeekTimesheet {
  weekStart: string;
  weekEnd: string;
  weekStatus?: 'draft' | 'submitted' | 'approved' | 'returned' | 'rejected' |'locked';
  adminComment?: string;
  data: WeekData[];
}

export default function TimesheetPage() {
  const { user } = useAuth();
  const [weekData, setWeekData] = useState<WeekTimesheet | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [historyWeeks, setHistoryWeeks] = useState<WeekTimesheet[]>([]);
  const [filteredHistory, setFilteredHistory] = useState<WeekTimesheet[]>([]);
  const [statusHistoryFilters, setStatusHistoryFilters] = useState<string[]>([]);
  const [expandedWeek, setExpandedWeek] = useState<string | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [weekProjects, setWeekProjects] = useState<Project[]>([]);
  const [projectRows, setProjectRows] = useState<(Project | null)[]>([null]);
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);
  const historyPerPage = 8;

  useEffect(() => {
    loadData();
  }, [currentWeekOffset]);

  const loadData = async () => {
    try {
      setLoading(true);
      const timesheetData = await userService.getWeekTimesheet(currentWeekOffset);
      const [projectsData, userWeekProjects] = await Promise.all([
        projectService.getProjects(),
        projectService.getUserWeekProjects(timesheetData.weekStart)
      ]);
      
      setWeekData(timesheetData);
      setProjects(projectsData);
      setWeekProjects(userWeekProjects);

if (userWeekProjects.length > 0) {
      setProjectRows(userWeekProjects);
    } else {
      setProjectRows([null]);
    }
    const selectedIds = userWeekProjects.map(p => p.id);
    const available = projectsData.filter(p => p.isActive && !selectedIds.includes(p.id));
    setAvailableProjects(available);

      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar dados');
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };



const adicionarLinhaProjeto = () => {
  setProjectRows(prev => [...prev, null]);
};


const removerProjeto = async (index: number, project: Project | null) => {
  
  if (projectRows.length === 1) {
    setProjectRows([null]);
    if (project) {
      setAvailableProjects(prev => [...prev, project].sort((a, b) => a.name.localeCompare(b.name)));
     
      await projectService.removeProjectFromWeek(project.id, weekData!.weekStart);
      await loadData();
    }
    return;
  }
  
 
  setProjectRows(prev => prev.filter((_, i) => i !== index));
  
  
  if (project) {
    setAvailableProjects(prev => [...prev, project].sort((a, b) => a.name.localeCompare(b.name)));
    
    await projectService.removeProjectFromWeek(project.id, weekData!.weekStart);
    await loadData();
  }
};


  const loadHistory = async () => {
    try {
      const promises = [];
      for (let i = -1; i >= -52; i--) {
        promises.push(userService.getWeekTimesheet(i));
      }
      const allWeeks = await Promise.all(promises);
      const submittedWeeks = allWeeks.filter(week => 
        week.weekStatus && week.weekStatus !== 'draft'
      );
      setHistoryWeeks(submittedWeeks);
      setFilteredHistory(submittedWeeks);
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (statusHistoryFilters.length === 0) {
      setFilteredHistory(historyWeeks);
    } else {
      const filtered = historyWeeks.filter(week => 
        statusHistoryFilters.includes(week.weekStatus || 'draft')
      );
      setFilteredHistory(filtered);
    }
    setHistoryPage(1);
  }, [statusHistoryFilters, historyWeeks]);

  const toggleHistoryFilter = (status: string) => {
    setStatusHistoryFilters(prev => {
      if (prev.includes(status)) {
        return prev.filter(s => s !== status);
      } else {
        return [...prev, status];
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      submitted: { label: 'Pendente', className: styles.statusSubmitted },
      returned: { label: 'Devolvida', className: styles.statusReturned },
      rejected: { label: 'Reprovada', className: styles.statusRejected },
      approved: { label: 'Aprovada', className: styles.statusApproved },
    };
    const badge = badges[status as keyof typeof badges] || { label: status, className: '' };
    return <span className={`${styles.statusBadge} ${badge.className}`}>{badge.label}</span>;
  };

  const calculateWeekTotal = (weekData: WeekData[]): number => {
    return weekData.reduce((total, day) => 
      total + Object.values(day.projects).reduce((sum, minutes) => sum + minutes, 0), 0
    );
  };

  const getUniqueProjects = (weekData: WeekData[]): string[] => {
    const projectsSet = new Set<string>();
    weekData.forEach(day => {
      Object.keys(day.projects).forEach(project => projectsSet.add(project));
    });
    return Array.from(projectsSet);
  };

  const totalHistoryPages = Math.ceil(filteredHistory.length / historyPerPage);
  const startHistoryIndex = (historyPage - 1) * historyPerPage;
  const endHistoryIndex = startHistoryIndex + historyPerPage;
  const currentHistoryWeeks = filteredHistory.slice(startHistoryIndex, endHistoryIndex);

  const formatMinutes = (minutes: number): string => {
    if (minutes === 0) return '';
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

  const parseTimeInput = (timeInput: string): number => {
    if (!timeInput || timeInput.trim() === '') return 0;
    const input = timeInput.trim();
    
    if (input.includes(':')) {
      const [hoursStr, minutesStr] = input.split(':');
      const hours = parseInt(hoursStr) || 0;
      const minutes = parseInt(minutesStr) || 0;
      if (minutes >= 60) throw new Error('Minutos devem ser menores que 60');
      const totalMinutes = (hours * 60) + minutes;
      if (totalMinutes > 1440) throw new Error('Não é possível lançar mais de 24 horas por dia');
      return totalMinutes;
    }
    
    if (/^\d+$/.test(input)) {
      const hours = parseInt(input);
      return hours * 60;
    }
    
    const regex = /^(?:(\d+)h)?(?:(\d+)min)?$/;
    const match = input.match(regex);
    if (match) {
      const hours = parseInt(match[1]) || 0;
      const minutes = parseInt(match[2]) || 0;
      const totalMinutes = (hours * 60) + minutes;
      if (totalMinutes > 1440) throw new Error('Não é possível lançar mais de 24 horas por dia');
      return totalMinutes;
    }
    throw new Error('Formato de tempo inválido. Use: 0:15, 1:30, 2h30min, 2h, 30min ou apenas número');
  };

  const handleTimeChange = async (date: string, projectName: string, timeInput: string, inputId?: string) => {
    try {
      setSaving(true);
      setError('');
      const minutes = parseTimeInput(timeInput);
      const result = await userService.saveTimesheet({ date, projectName, minutes });
      
      if (weekData) {
        const updatedWeekData = { ...weekData };
        const dayIndex = updatedWeekData.data.findIndex(day => day.date === date);
        if (dayIndex !== -1) {
          updatedWeekData.data[dayIndex] = {
            ...updatedWeekData.data[dayIndex],
            projects: {
              ...updatedWeekData.data[dayIndex].projects,
              [projectName]: minutes
            }
          };
          setWeekData(updatedWeekData);
        }
      }

      if (inputId) {
        const inputElement = document.getElementById(inputId) as HTMLInputElement;
        if (inputElement) {
          inputElement.value = formatMinutes(minutes);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const getDayName = (dateString: string): string => {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return days[date.getDay()];
  };

  const formatDate = (dateString: string): string => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month.padStart(2, '0')}`;
  };

  const isToday = (dateString: string): boolean => {
  // ✅ Usar data local ao invés de UTC
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const localDate = `${year}-${month}-${day}`;
  
  return dateString === localDate;
};

  const isFutureDate = (dateString: string): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const inputDate = new Date(dateString + 'T00:00:00');
    inputDate.setHours(0, 0, 0, 0);
    return inputDate > today;
  };

  const navegarSemana = (direcao: 'anterior' | 'proxima') => {
    setCurrentWeekOffset(prev => direcao === 'anterior' ? prev - 1 : prev + 1);
  };

  const voltarSemanaAtual = () => {
    setCurrentWeekOffset(0);
  };

  const handleUpdateWeekStatus = async (status: 'draft' | 'submitted' |'approved' | 'locked') => {
    if (!weekData) return;
    try {
      setSaving(true);
      await userService.updateWeekStatus({
        weekStart: weekData.weekStart,
        status
      });
      await loadData();
      await loadHistory();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao atualizar status da semana');
    } finally {
      setSaving(false);
    }
  };

  const canEditWeek = (): boolean => {
    if (!weekData) return false;
    const status = weekData.weekStatus || 'draft';
    const isFutureWeek = currentWeekOffset > 0;
    if (isFutureWeek) return false;
    if (status === 'draft') return true;
    if (status === 'submitted') return false;
    if (status === 'approved') return false;
    if (status === 'locked') return user?.role === 'admin';
    return false;
  };




if (!user) {
  return <div className={styles.carregando}>Carregando...</div>;
}

  if (loading) {
    return <div className={styles.carregando}>Carregando timesheet...</div>;
  }

  return (
    <DashboardLayout userRole={user?.role === 'admin' ? 'admin' : 'user'}>
      <div className={styles.container}>
        <div className={styles.cabecalho}>
          <h1>Registro de Ponto</h1>
        </div>

        {error && <div className={styles.erro}>{error}</div>}

        {/* Carrossel de navegação da semana */}
        <div className={styles.carrosselSemana}>
          <button 
            className={styles.botaoSemana}
            onClick={() => navegarSemana('anterior')}
            disabled={loading}
          >
            ← Anterior
          </button>
          
          {currentWeekOffset !== 0 && (
            <button 
              className={styles.botaoSemanaAtual}
              onClick={voltarSemanaAtual}
              disabled={loading}
            >
              Ver Semana Atual
            </button>
          )}
          
          <button 
            className={styles.botaoSemana}
            onClick={() => navegarSemana('proxima')}
            disabled={loading}
          >
            Próxima →
          </button>
        </div>

        {weekData && (
          <>
            

{/* Tabela sempre visível (com linhas vazias ou preenchidas) */}
<div className={styles.tabela}>
  {/* Cabeçalho */}
  <div className={styles.linha + ' ' + styles.linhaHeader}>
   <div className={styles.colunaProjeto}>
  <div className={styles.headerProjetoContainer}>
    <span>Projeto</span>
    {canEditWeek() && (
      <button
        className={styles.addRowBtn}
        onClick={adicionarLinhaProjeto}
        disabled={loading || saving}
        title="Adicionar projeto"
      >
        +
      </button>
    )}
  </div>
</div>
    {weekData.data.map((day) => (
      <div 
        key={day.date}
        className={`${styles.coluna} ${styles.colunaDia} ${isToday(day.date) ? styles.hoje : ''}`}
      >
        <div className={styles.nomeDia}>{getDayName(day.date)}</div>
        <div className={styles.dataDia}>{formatDate(day.date)}</div>
      </div>
    ))}
    <div className={styles.coluna + ' ' + styles.colunaTotal}>
      <span>Total</span>
    </div>
  </div>

  {/* Linhas dos projetos (ou dropdowns vazios) */}
  {projectRows.map((project, rowIndex) => {
    if (!weekData) return null;
    
    return (
      <div key={rowIndex} className={styles.linha + ' ' + styles.linhaProjeto}>
        <div className={styles.coluna + ' ' + styles.colunaProjeto}>
         {project === null ? (
  // Linha vazia - mostrar botão que abre modal
  <button
    className={styles.selectProjectBtn}
    onClick={() => setShowProjectsModal(true)}
    disabled={!canEditWeek()}
  >
    <span>Projeto</span>
    <ChevronDown size={16} />
  </button>
) : (
            // Linha com projeto - mostrar nome + botão X
            <div className={styles.projectNameContainer}>
              <span className={styles.nomeProjeto} title={project.description}>
                {project.name}
              </span>
              {canEditWeek() && (
                <button
                  className={styles.removeProjectBtn}
                  onClick={() => removerProjeto(rowIndex, project)}
                  title="Remover projeto"
                >
                  ✕
                </button>
              )}
            </div>
          )}
        </div>
        
        {/* Células de horas (só funcionam se tem projeto) */}
        {weekData.data.map((day) => {
          if (project === null) {
            // Linha vazia - célula desabilitada
            return (
              <div key={day.date} className={styles.coluna + ' ' + styles.colunaDia}>
                <input
                  type="text"
                  className={`${styles.inputTempo} ${styles.desabilitado}`}
                  disabled
                  placeholder="-"
                />
              </div>
            );
          }
          
          // Linha com projeto - input normal
          const minutes = day.projects[project.name] || 0;
          const isFuture = isFutureDate(day.date);
          const isLockedByWeekStatus = !isFuture && !canEditWeek();
          const isDisabled = isFuture || isLockedByWeekStatus;
          const inputId = `input-${project.id}-${day.date}`;
          
          return (
            <div key={day.date} className={styles.coluna + ' ' + styles.colunaDia}>
              <input
                id={inputId}
                type="text"
                className={`${styles.inputTempo} ${isDisabled ? styles.desabilitado : ''}`}
                defaultValue={formatMinutes(minutes)}
                onBlur={(e) => {
                  if (!isDisabled) {
                    handleTimeChange(day.date, project.name, e.target.value, inputId);
                  }
                }}
                placeholder="0h"
                disabled={isDisabled || saving}
                title={
                  isFuture 
                    ? 'Não é possível lançar em datas futuras' 
                    : isLockedByWeekStatus 
                      ? `Semana ${weekData.weekStatus === 'submitted' ? 'enviada' : 'bloqueada'}`
                      : 'Formato: 0:15, 1:30, 2h30min, 2h, 30min ou número'
                }
              />
            </div>
          );
        })}
        
        {/* Coluna de total */}
        <div className={styles.coluna + ' ' + styles.colunaTotal}>
          <span className={styles.valorTotal}>
            {project === null ? '-' : formatMinutes(
              weekData.data.reduce((total, day) => 
                total + (day.projects[project.name] || 0), 0
              )
            )}
          </span>
        </div>
      </div>
    );
  })}

  {/* Linha de totais */}
  {weekData && (
    <div className={styles.linha + ' ' + styles.linhaTotal}>
      <div className={styles.coluna + ' ' + styles.colunaProjeto}>
        <span className={styles.textoTotal}>Total</span>
      </div>
      {weekData.data.map((day) => {
        const dayTotal = Object.values(day.projects).reduce((sum, minutes) => sum + minutes, 0);
        return (
          <div key={day.date} className={styles.coluna + ' ' + styles.colunaDia}>
            <span className={styles.valorTotal}>
              {formatMinutes(dayTotal)}
            </span>
          </div>
        );
      })}
      <div className={styles.coluna + ' ' + styles.colunaTotal}>
        <span className={styles.totalGeral}>
          {formatMinutes(
            weekData.data.reduce((total, day) => 
              total + Object.values(day.projects).reduce((sum, minutes) => sum + minutes, 0), 0
            )
          )}
        </span>
      </div>
    </div>
  )}
</div>


            {/* Controles de status da semana */}
            <div className={styles.controlesSemana}>
              <div className={styles.statusSemana}>
                Status: <span className={`${styles.statusBadge} ${styles[weekData.weekStatus || 'draft']}`}>
                  {weekData.weekStatus === 'draft' ? 'Rascunho' :
                   weekData.weekStatus === 'submitted' ? 'Enviada' :
                   weekData.weekStatus === 'approved' ? 'Aprovada' :
                   weekData.weekStatus === 'returned' ? 'Devolvida para Revisão' :
                   weekData.weekStatus === 'rejected' ? 'Reprovada' :
                   weekData.weekStatus === 'locked' ? 'Bloqueada' : 'Rascunho'}
                </span>
              </div>
              
              <div className={styles.botoesStatus}>
                {(weekData.weekStatus === 'draft' || !weekData.weekStatus) && (
                  <button 
                    className={styles.botaoSalvarSemana}
                    onClick={() => handleUpdateWeekStatus('submitted')}
                    disabled={saving || currentWeekOffset > 0}
                  >
                    💾 Enviar para Aprovação
                  </button>
                )}
                
                {weekData.weekStatus === 'submitted' && (
                  <button 
                    className={styles.botaoEditarSemana}
                    onClick={() => handleUpdateWeekStatus('draft')}
                    disabled={saving}
                  >
                    ✏️ Voltar para Rascunho
                  </button>
                )}
                
                {(weekData.weekStatus === 'returned' || weekData.weekStatus === 'rejected') && (
                  <button 
                    className={styles.botaoEditarSemana}
                    onClick={() => handleUpdateWeekStatus('draft')}
                    disabled={saving}
                  >
                    ✏️ Editar e Corrigir
                  </button>
                )}
                
                {weekData.weekStatus === 'approved' && (
                  <div className={styles.mensagemAprovada}>
                    ⚠️ Semana aprovada e bloqueada permanentemente
                  </div>
                )}
              </div>
            </div>

            {weekData.adminComment && (
              <div className={styles.comentarioAdmin}>
                <h4>📝 Comentário do Administrador:</h4>
                <p>{weekData.adminComment}</p>
              </div>
            )}
          </>
        )}

        {saving && (
          <div className={styles.indicadorSalvando}>
            Salvando...
          </div>
        )}

        {/* Histórico de Registros */}
        <div className={styles.historicoSection}>
          <h2 className={styles.historicoTitle}>Histórico de Registros</h2>
          
          <div className={styles.historicoFilters}>
            <label className={styles.filterLabel}>Filtrar por status:</label>
            <div className={styles.checkboxGroup}>
              {[
                { value: 'submitted', label: 'Pendente' },
                { value: 'approved', label: 'Aprovada' },
                { value: 'returned', label: 'Devolvida' },
                { value: 'rejected', label: 'Reprovada' },
              ].map(status => (
                <label key={status.value} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={statusHistoryFilters.includes(status.value)}
                    onChange={() => toggleHistoryFilter(status.value)}
                  />
                  {status.label}
                </label>
              ))}
            </div>
            
            {statusHistoryFilters.length > 0 && (
              <button 
                className={styles.btnClearFilters}
                onClick={() => setStatusHistoryFilters([])}
              >
                Limpar Filtros
              </button>
            )}
          </div>

          {currentHistoryWeeks.length === 0 ? (
            <div className={styles.emptyHistory}>
              {statusHistoryFilters.length > 0 
                ? 'Nenhuma semana encontrada com os filtros selecionados.'
                : 'Você ainda não possui histórico de registros enviados.'}
            </div>
          ) : (
            <>
              <div className={styles.historicoList}>
                {currentHistoryWeeks.map((week) => {
                  const totalMinutes = calculateWeekTotal(week.data);
                  const isExpanded = expandedWeek === week.weekStart;
                  const projects = getUniqueProjects(week.data);
                  
                  return (
                    <div key={week.weekStart} className={styles.historicoItem}>
                      <div 
                        className={styles.historicoHeader}
                        onClick={() => setExpandedWeek(isExpanded ? null : week.weekStart)}
                      >
                        <div className={styles.historicoInfo}>
                          <span className={styles.historicoWeek}>
                            {formatDate(week.weekStart)} - {formatDate(week.weekEnd)}
                          </span>
                          <div className={styles.historicoMeta}>
                            {getStatusBadge(week.weekStatus || 'draft')}
                            <span className={styles.historicoTotal}>
                              Total: <strong>{formatMinutes(totalMinutes)}</strong>
                            </span>
                          </div>
                        </div>
                        
                        <button className={styles.btnExpand}>
                          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className={styles.historicoDetails}>
                          {week.adminComment && (
                            <div className={styles.adminCommentBox}>
                              <strong>Comentário do Administrador:</strong>
                              <p>{week.adminComment}</p>
                            </div>
                          )}

                          <div className={styles.historicoTable}>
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
                                    {formatMinutes(totalMinutes)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {totalHistoryPages > 1 && (
                <div className={styles.pagination}>
                  <button
                    onClick={() => setHistoryPage(p => Math.max(1, p - 1))}
                    disabled={historyPage === 1}
                    className={styles.pageButton}
                  >
                    <ChevronLeft size={20} />
                    Anterior
                  </button>
                  
                  <span className={styles.pageInfo}>
                    Página {historyPage} de {totalHistoryPages}
                  </span>

                  <button
                    onClick={() => setHistoryPage(p => Math.min(totalHistoryPages, p + 1))}
                    disabled={historyPage === totalHistoryPages}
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

      {/* Modal de Gerenciamento de Projetos */}
      {showProjectsModal && weekData && (
        <ManageWeekProjectsModal
          weekStart={weekData.weekStart}
          onClose={() => setShowProjectsModal(false)}
          onSave={() => {
            loadData();
          }}
        />
      )}
    </DashboardLayout>
  );
}
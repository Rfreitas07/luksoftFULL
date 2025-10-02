'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { userService, projectService } from '@/lib/api';
import styles from './timesheet.module.css';
import DashboardLayout from '@/components/layout/DashboardLayout';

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
  weekStatus?: 'draft' | 'submitted' | 'approved' | 'locked'; // ADICIONAR 'approved'
  data: WeekData[];
}

export default function TimesheetPage() {
  const { user } = useAuth();
  const [weekData, setWeekData] = useState<WeekTimesheet | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 = semana atual, -1 = anterior, +1 = próxima

  // Carregar dados iniciais
  useEffect(() => {
    loadData();
  }, [currentWeekOffset]); // Recarrega quando muda a semana

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Carrega dados com weekOffset da API
      const [timesheetData, projectsData] = await Promise.all([
        userService.getWeekTimesheet(currentWeekOffset), // Passa o offset para a API
        projectService.getProjects()
      ]);
      
      // DEBUG: Ver o que está vindo da API
      console.log('=== DEBUG LOAD DATA ===');
      console.log('timesheetData completo:', timesheetData);
      console.log('weekStatus:', timesheetData.weekStatus);
      
      setWeekData(timesheetData);
      setProjects(projectsData);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar dados');
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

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
    
    // Formato H:MM (ex: 0:15, 1:30, 8:45)
    if (input.includes(':')) {
      const [hoursStr, minutesStr] = input.split(':');
      const hours = parseInt(hoursStr) || 0;
      const minutes = parseInt(minutesStr) || 0;
      
      if (minutes >= 60) {
        throw new Error('Minutos devem ser menores que 60');
      }
      
      const totalMinutes = (hours * 60) + minutes;
      
      if (totalMinutes > 1440) {
        throw new Error('Não é possível lançar mais de 24 horas por dia');
      }
      
      return totalMinutes;
    }
    
    // Formato apenas número = horas (ex: "1" = 1 hora)
    if (/^\d+$/.test(input)) {
      const hours = parseInt(input);
      return hours * 60;
    }
    
    // Formato "Xh" ou "XhYmin" 
    const regex = /^(?:(\d+)h)?(?:(\d+)min)?$/;
    const match = input.match(regex);
    
    if (match) {
      const hours = parseInt(match[1]) || 0;
      const minutes = parseInt(match[2]) || 0;
      
      const totalMinutes = (hours * 60) + minutes;
      
      if (totalMinutes > 1440) {
        throw new Error('Não é possível lançar mais de 24 horas por dia');
      }
      
      return totalMinutes;
    }
    
    throw new Error('Formato de tempo inválido. Use: 0:15, 1:30, 2h30min, 2h, 30min ou apenas número');
  };

  const handleTimeChange = async (date: string, projectName: string, timeInput: string, inputId?: string) => {
    try {
      setSaving(true);
      setError('');

      const minutes = parseTimeInput(timeInput);
      console.log('Enviando dados:', { date, projectName, minutes });
      
      const result = await userService.saveTimesheet({
        date,
        projectName,
        minutes
      });
      
      console.log('Resposta da API:', result);

      // Atualiza os dados localmente para feedback imediato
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

      // Atualiza o valor do input com a formatação correta
      if (inputId) {
        const inputElement = document.getElementById(inputId) as HTMLInputElement;
        if (inputElement) {
          inputElement.value = formatMinutes(minutes);
        }
      }
      
    } catch (err: any) {
      console.error('Erro completo:', err);
      console.error('Response data:', err.response?.data);
      console.error('Status:', err.response?.status);
      
      setError(err.response?.data?.message || err.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const getDayName = (dateString: string): string => {
    // Evitar problemas de timezone usando cálculo manual
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day); // month é 0-indexed
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return days[date.getDay()];
  };

  const formatDate = (dateString: string): string => {
    // Usar apenas a string da data sem conversão de timezone
    const [year, month, day] = dateString.split('-');
    return `${day}/${month.padStart(2, '0')}`;
  };

  const isToday = (dateString: string): boolean => {
    const today = new Date().toISOString().split('T')[0];
    return dateString === today;
  };

  const isFutureDate = (dateString: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const inputDate = new Date(dateString + 'T00:00:00'); // Força timezone local
  inputDate.setHours(0, 0, 0, 0);
  
  // Bloqueia apenas se for DEPOIS de hoje (amanhã em diante)
  return inputDate > today;
};

  // Funções do carrossel de semanas
  const navegarSemana = (direcao: 'anterior' | 'proxima') => {
    setCurrentWeekOffset(prev => direcao === 'anterior' ? prev - 1 : prev + 1);
  };

  const voltarSemanaAtual = () => {
    setCurrentWeekOffset(0);
  };

  // Funções para controle de status da semana
  const handleUpdateWeekStatus = async (status: 'draft' | 'submitted' |'approved' | 'locked') => {
    if (!weekData) return;
    
    try {
      setSaving(true);
      
      console.log('=== DEBUG WEEK STATUS ===');
      console.log('Enviando status:', { weekStart: weekData.weekStart, status });
      
      const result = await userService.updateWeekStatus({
        weekStart: weekData.weekStart,
        status
      });
      
      console.log('Resposta updateWeekStatus:', result);
      
      // Recarrega os dados da API para pegar o novo status
      await loadData();
      
    } catch (err: any) {
      console.error('Erro ao atualizar status:', err);
      setError(err.response?.data?.message || 'Erro ao atualizar status da semana');
    } finally {
      setSaving(false);
    }
  };

 const canEditWeek = (): boolean => {
  if (!weekData) return false;
  
  const status = weekData.weekStatus || 'draft';
  const isFutureWeek = currentWeekOffset > 0;
  
  // Semanas futuras nunca são editáveis
  if (isFutureWeek) return false;
  
  // Se está em draft, sempre editável
  if (status === 'draft') return true;
  
  // Se está submitted, NÃO é editável (usuário aguardando aprovação)
  if (status === 'submitted') return false;
  
  // Se está approved, TOTALMENTE BLOQUEADA (nem admin edita)
  if (status === 'approved') return false;
  
  // Se está locked, só admin pode editar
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
    <DashboardLayout userRole="user">
      <div className={styles.container}>
        <div className={styles.cabecalho}>
          <h1>Registro de Ponto</h1>
        </div>

        {error && (
          <div className={styles.erro}>
            {error}
          </div>
        )}

        {/* Carrossel de navegação da semana */}
        <div className={styles.carrosselSemana}>
          <button 
            className={styles.botaoSemana}
            onClick={() => navegarSemana('anterior')}
            disabled={loading}
          >
            ← Semana Anterior
          </button>
          
          {currentWeekOffset !== 0 && (
            <button 
              className={styles.botaoSemanaAtual}
              onClick={voltarSemanaAtual}
              disabled={loading}
            >
              Semana Atual
            </button>
          )}
          
          <button 
            className={styles.botaoSemana}
            onClick={() => navegarSemana('proxima')}
            disabled={loading}
          >
            Próxima Semana →
          </button>
        </div>


        {weekData && (
          <div className={styles.tabela}>
            {/* Cabeçalho */}
            <div className={styles.linha + ' ' + styles.linhaHeader}>
              <div className={styles.coluna + ' ' + styles.colunaProjeto}>
                <span>Projeto</span>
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

            {/* Linhas dos projetos */}
           {/* Linhas dos projetos */}
{projects.filter(p => p.isActive).map((project) => (
  <div key={project.id} className={styles.linha + ' ' + styles.linhaProjeto}>
    <div className={styles.coluna + ' ' + styles.colunaProjeto}>
      <span className={styles.nomeProjeto} title={project.description}>
        {project.name}
      </span>
    </div>
    
    {weekData.data.map((day) => {
      const minutes = day.projects[project.name] || 0;
      
      // NOVA LÓGICA - Data futura sempre desabilita
      const isFuture = isFutureDate(day.date);
      
      // Status da semana só bloqueia se não for data futura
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
                ? 'Não é possível lançar em datas futuras (a partir de amanhã)' 
                : isLockedByWeekStatus 
                  ? `Semana ${weekData.weekStatus === 'submitted' ? 'enviada' : 'bloqueada'} - clique em "Editar Semana" para liberar`
                  : 'Formato: 0:15, 1:30, 2h30min, 2h, 30min ou número (ex: 1)'
            }
          />
        </div>
      );
    })}
    
    <div className={styles.coluna + ' ' + styles.colunaTotal}>
      <span className={styles.valorTotal}>
        {formatMinutes(
          weekData.data.reduce((total, day) => 
            total + (day.projects[project.name] || 0), 0
          )
        )}
      </span>
    </div>
  </div>
))}
            {/* Linha de totais */}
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
          </div>
        )}



{/* Controles de status da semana */}
 {/* Controles de status da semana */}
{weekData && (
  <div className={styles.controlesSemana}>
    <div className={styles.statusSemana}>
      Status: <span className={`${styles.statusBadge} ${styles[weekData.weekStatus || 'draft']}`}>
        {weekData.weekStatus === 'draft' ? 'Rascunho' :
         weekData.weekStatus === 'submitted' ? 'Enviada para Aprovação' :
         weekData.weekStatus === 'approved' ? 'Aprovada e Bloqueada' :
         weekData.weekStatus === 'locked' ? 'Bloqueada' : 'Rascunho'}
      </span>
    </div>
    
    <div className={styles.botoesStatus}>
      {/* Botão Salvar Semana - só aparece em draft */}
      {(weekData.weekStatus === 'draft' || !weekData.weekStatus) && (
        <button 
          className={styles.botaoSalvarSemana}
          onClick={() => handleUpdateWeekStatus('submitted')}
          disabled={saving || currentWeekOffset > 0}
        >
          💾 Enviar para Aprovação
        </button>
      )}
      
      {/* Botão Editar Semana - só aparece em submitted */}
      {weekData.weekStatus === 'submitted' && (
        <button 
          className={styles.botaoEditarSemana}
          onClick={() => handleUpdateWeekStatus('draft')}
          disabled={saving}
        >
          ✏️ Voltar para Rascunho
        </button>
      )}
      
      {/* Botões de Admin */}
      {user?.role === 'admin' && (
        <>
          {/* Aprovar Semana - só em submitted */}
          {weekData.weekStatus === 'submitted' && (
            <button 
              className={styles.botaoAprovarSemana}
              onClick={() => handleUpdateWeekStatus('approved')}
              disabled={saving}
            >
              ✅ Aprovar e Bloquear
            </button>
          )}
          
          {/* Bloquear manualmente - não em approved */}
          {weekData.weekStatus !== 'locked' && weekData.weekStatus !== 'approved' && (
            <button 
              className={styles.botaoBloquearSemana}
              onClick={() => handleUpdateWeekStatus('locked')}
              disabled={saving}
            >
              🔒 Bloquear Semana
            </button>
          )}
          
          {/* Desbloquear - só em locked */}
          {weekData.weekStatus === 'locked' && (
            <button 
              className={styles.botaoDesbloquearSemana}
              onClick={() => handleUpdateWeekStatus('draft')}
              disabled={saving}
            >
              🔓 Desbloquear Semana
            </button>
          )}
        </>
      )}
      
      {/* Mensagem para semanas approved */}
      {weekData.weekStatus === 'approved' && (
        <div className={styles.mensagemAprovada}>
          ⚠️ Semana aprovada e bloqueada permanentemente
        </div>
      )}
    </div>
  </div>
)}
        {saving && (
          <div className={styles.indicadorSalvando}>
            Salvando...
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
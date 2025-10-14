"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  adminService,
  TimesheetStatistics,
  TimesheetListItem,
} from "@/lib/api";
import styles from "./timesheets.module.css";
import { Clock, RotateCcw, X, ChevronLeft, ChevronRight } from "lucide-react";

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
  const [statistics, setStatistics] = useState<TimesheetStatistics | null>(
    null
  );
  const [allTimesheets, setAllTimesheets] = useState<TimesheetListItem[]>([]); // 🆕 Todos os timesheets
  const [displayedTimesheets, setDisplayedTimesheets] = useState<
    TimesheetListItem[]
  >([]); // 🆕 Filtrados
  const [userSummaries, setUserSummaries] = useState<UserTimesheetSummary[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filtros
  const [userNameFilter, setUserNameFilter] = useState<string>("");
  const [userEmailFilter, setUserEmailFilter] = useState<string>("");
  const [dateFromFilter, setDateFromFilter] = useState<string>("");
  const [dateToFilter, setDateToFilter] = useState<string>("");

  useEffect(() => {
    loadData();
  }, []);

  // 🆕 Aplicar filtros automaticamente quando mudar nome/email
  useEffect(() => {
    applyFilters();
  }, [userNameFilter, userEmailFilter, allTimesheets]);

  // Resetar para página 1 quando filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
  }, [userNameFilter, userEmailFilter, dateFromFilter, dateToFilter]);

  const groupTimesheetsByUser = (
    timesheetsList: TimesheetListItem[]
  ): UserTimesheetSummary[] => {
    const userMap = new Map<number, UserTimesheetSummary>();

    // 🆕 Só filtra por 'submitted' se não houver filtro de nome/email
    const hasUserFilter = userNameFilter || userEmailFilter;
    const filteredList = hasUserFilter
      ? timesheetsList
      : timesheetsList.filter((ts) => ts.status === "submitted");

    filteredList.forEach((timesheet) => {
      if (!userMap.has(timesheet.userId)) {
        userMap.set(timesheet.userId, {
          userId: timesheet.userId,
          userName: timesheet.userName,
          userEmail: timesheet.userEmail,
          totalWeeks: 0,
          lastSubmissionDate: timesheet.submittedAt
            ? new Date(timesheet.submittedAt).toISOString()
            : timesheet.weekStart || "", // 🆕 Pode ser vazio se não tiver timesheets
          pendingCount: 0,
          approvedCount: 0,
          returnedCount: 0,
          rejectedCount: 0,
        });
      }

      const userSummary = userMap.get(timesheet.userId)!;

      // 🆕 Não conta se for status 'none' (usuário sem timesheets)
      if (timesheet.status !== "none") {
        userSummary.totalWeeks++;

        const currentSubmittedAt = timesheet.submittedAt
          ? new Date(timesheet.submittedAt).toISOString()
          : timesheet.weekStart;

        if (
          currentSubmittedAt &&
          currentSubmittedAt > userSummary.lastSubmissionDate
        ) {
          userSummary.lastSubmissionDate = currentSubmittedAt;
        }

        if (timesheet.status === "submitted") userSummary.pendingCount++;
        if (timesheet.status === "approved") userSummary.approvedCount++;
        if (timesheet.status === "returned") userSummary.returnedCount++;
        if (timesheet.status === "rejected") userSummary.rejectedCount++;
      }
    });

    return Array.from(userMap.values());
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, timesheetsData, usersData] = await Promise.all([
        adminService.getTimesheetStatistics(),
        adminService.getTimesheetList(), // Todos os timesheets
        adminService.getAllUsers(1, 9999), // 🆕 Todos os usuários
      ]);

      setStatistics(statsData);
      setAllTimesheets(timesheetsData);

      // 🆕 Combinar timesheets com usuários que não têm timesheets
      const timesheetUserIds = new Set(timesheetsData.map((ts) => ts.userId));

      // Criar timesheets "vazios" para usuários sem registros
      const emptyTimesheets: TimesheetListItem[] = usersData.users
        .filter((user) => !timesheetUserIds.has(user.id))
        .map((user) => ({
          id: user.id,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          weekStart: "",
          weekEnd: "",
          totalMinutes: 0,
          status: "none", // 🆕 Status especial para usuários sem timesheets
          submittedAt: undefined,
          adminComment: undefined,
        }));

      // Combinar timesheets reais com vazios
      const allData = [...timesheetsData, ...emptyTimesheets];
      setAllTimesheets(allData);

      // Por padrão mostra apenas submitted
      const submittedOnly = timesheetsData.filter(
        (ts) => ts.status === "submitted"
      );
      setDisplayedTimesheets(submittedOnly);
      setUserSummaries(groupTimesheetsByUser(submittedOnly));
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao carregar dados");
      console.error("Erro:", err);
    } finally {
      setLoading(false);
    }
  };

  // 🆕 Filtro automático de nome/email
  const applyFilters = () => {
    let filtered = [...allTimesheets];

    // Filtro por nome
    if (userNameFilter) {
      filtered = filtered.filter((ts) =>
        ts.userName.toLowerCase().includes(userNameFilter.toLowerCase())
      );
    }

    // Filtro por email
    if (userEmailFilter) {
      filtered = filtered.filter((ts) =>
        ts.userEmail.toLowerCase().includes(userEmailFilter.toLowerCase())
      );
    }

    setDisplayedTimesheets(filtered);
    setUserSummaries(groupTimesheetsByUser(filtered));
  };

  // 🆕 Filtro de período (mantém botão)
  const handlePeriodFilter = async () => {
    try {
      setLoading(true);

      let filtered = [...allTimesheets];

      if (dateFromFilter) {
        filtered = filtered.filter((ts) => ts.weekStart >= dateFromFilter);
      }

      if (dateToFilter) {
        filtered = filtered.filter((ts) => ts.weekStart <= dateToFilter);
      }

      setDisplayedTimesheets(filtered);
      setUserSummaries(groupTimesheetsByUser(filtered));
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao filtrar");
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setUserNameFilter("");
    setUserEmailFilter("");
    setDateFromFilter("");
    setDateToFilter("");
    loadData();
  };

  const formatDate = (dateStr: string): string => {
    try {
      const date = new Date(dateStr);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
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
            <button onClick={() => setError("")}>✕</button>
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
    
    {/* Segunda linha: Nome e Email */}
    <div className={styles.fitersAutomatic}>
      <div className={styles.filterGroup}>
        <label>Nome do Usuário</label>
        <input
          type="text"
          placeholder="Digite o nome (busca automática)"
          value={userNameFilter}
          onChange={(e) => setUserNameFilter(e.target.value)}
        />
      </div>

      <div className={styles.filterGroup}>
        <label>Email do Usuário</label>
        <input
          type="email"
          placeholder="Digite o email (busca automática)"
          value={userEmailFilter}
          onChange={(e) => setUserEmailFilter(e.target.value)}
        />
      </div>
    </div>

    {/* Terceira linha: Período + Botões */}
    <div className={styles.filtersPeriodo}>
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
        <button onClick={handlePeriodFilter} className={styles.btnFilter}>
          Filtrar Período
        </button>
        <button onClick={clearFilters} className={styles.btnClear}>
          Limpar Tudo
        </button>
      </div>
    </div>

  </div>
</div>

        {/* Tabela de Usuários */}
        <div className={styles.tableCard}>
          <h3>
            Usuários ({userSummaries.length})
            {(userNameFilter || userEmailFilter) && (
              <span
                style={{
                  fontSize: "0.9rem",
                  fontWeight: "normal",
                  marginLeft: "10px",
                }}
              >
                - Mostrando todos os usuários que correspondem ao filtro
              </span>
            )}
          </h3>

          {currentUsers.length === 0 ? (
            <div className={styles.emptyState}>
              {userNameFilter || userEmailFilter
                ? "Nenhum usuário encontrado com este nome/email."
                : "Nenhum usuário com pendências no momento."}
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
                            <div className={styles.userName}>
                              {user.userName}
                            </div>
                            <div className={styles.userEmail}>
                              {user.userEmail}
                            </div>
                          </div>
                        </td>
                        <td className={styles.weeksCount}>
                          {user.totalWeeks === 0 ? (
                            <span
                              style={{ color: "#6b7280", fontStyle: "italic" }}
                            >
                              Sem pendências
                            </span>
                          ) : (
                            `${user.totalWeeks} ${
                              user.totalWeeks === 1 ? "semana" : "semanas"
                            }`
                          )}
                        </td>
                        <td>
                          {user.lastSubmissionDate ? (
                            formatDate(user.lastSubmissionDate)
                          ) : (
                            <span style={{ color: "#6b7280" }}>-</span>
                          )}
                        </td>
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
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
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

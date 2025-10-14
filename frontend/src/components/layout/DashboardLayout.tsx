'use client';

import { ReactNode, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  User, 
  LogOut, 
  Menu, 
  X, 
  Home, 
  Settings, 
  Clock,
  Users,
  Shield,
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
   Briefcase
} from 'lucide-react';
import { useAuth, useUserSync } from '@/context/AuthContext';
import styles from './DashboardLayout.module.css';

interface DashboardLayoutProps {
  children: ReactNode;
  userRole: 'admin' | 'user';
}

interface NotificationData {
  id: number;
  title: string;
  message: string;
  read: boolean;
  timestamp: Date;
}

export default function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentTime, setCurrentTime] = useState('');
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  
  // Usar AuthContext em vez de localStorage direto
  const { user, logout, isLoading } = useAuth();
  const { syncVersion } = useUserSync(); // Para forçar re-renders quando dados mudam
  
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Atualiza o relógio a cada minuto
  useEffect(() => {
    if (!isMounted) return;
    
    const updateTime = () => {
      const now = new Date();
      const days = ['DOMINGO', 'SEGUNDA-FEIRA', 'TERÇA-FEIRA', 'QUARTA-FEIRA', 'QUINTA-FEIRA', 'SEXTA-FEIRA', 'SÁBADO'];
      const dayName = days[now.getDay()];
      const day = now.getDate().toString().padStart(2, '0');
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const year = now.getFullYear();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      
      setCurrentTime(`${dayName}\n${day}/${month}/${year}\n${hours}:${minutes} hs`);
    };
    
    updateTime();
    const interval = setInterval(updateTime, 60000);
    
    return () => clearInterval(interval);
  }, [isMounted]);

  // Simula dados de notificações
  useEffect(() => {
    const mockNotifications: NotificationData[] = [
      { id: 1, title: 'Nova mensagem', message: 'Você tem uma nova mensagem', read: false, timestamp: new Date() },
      { id: 2, title: 'Atualização do sistema', message: 'Sistema será atualizado', read: false, timestamp: new Date() },
      { id: 3, title: 'Reunião agendada', message: 'Reunião às 14h', read: true, timestamp: new Date() }
    ];
    setNotifications(mockNotifications);
  }, []);

  const handleLogout = () => {
    logout(); // Usar função do AuthContext
  };

  const getAvatarUrl = () => {
    if (!user?.avatar) return null;
    if (user.avatar.startsWith('http')) return user.avatar;
    return `http://localhost:3000${user.avatar}`;
  };

  const menuItems = userRole === 'admin' ? [
    { icon: Home, label: 'Dashboard', href: '/admin' },
     { icon: User, label: 'Meu Perfil', href: '/profile' },
     { icon: Briefcase, label: 'Projetos', href: '/admin/projects' },
     { icon: Clock, label: 'Timesheet', href: '/timesheet' },
    { icon: Users, label: 'Gerenciar Usuários', href: '/admin/users' },
    { icon: Clock, label: 'Gerenciar Ponto', href: '/admin/timesheets' },
    { icon: Shield, label: 'Configurações', href: '/admin/settings' },
  ] : [
    { icon: Home, label: 'Dashboard', href: '/dashboard' },
    { icon: User, label: 'Meu Perfil', href: '/profile' },
    { icon: Clock, label: 'Timesheet', href: '/timesheet' },
    { icon: Settings, label: 'Configurações', href: '/dashboard/settings' },
  ];

  // Funções do calendário
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const changeMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const selectDate = (day: number) => {
    const selected = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(selected);
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Dias vazios no início
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className={styles.calendarDayEmpty}></div>);
    }

    // Dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = selectedDate && 
        selectedDate.getDate() === day && 
        selectedDate.getMonth() === currentDate.getMonth() &&
        selectedDate.getFullYear() === currentDate.getFullYear();
      
      const isToday = new Date().getDate() === day && 
        new Date().getMonth() === currentDate.getMonth() &&
        new Date().getFullYear() === currentDate.getFullYear();

      days.push(
        <button
          key={day}
          className={`${styles.calendarDay} ${isSelected ? styles.calendarDaySelected : ''} ${isToday ? styles.calendarDayToday : ''}`}
          onClick={() => selectDate(day)}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const getUnreadNotificationCount = () => {
    return notifications.filter(n => !n.read).length;
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Loading state
  if (isLoading || !user) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          Carregando dados do usuário...
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${isSidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.logo}>
            <Image
              src="/logoLuktrans.png"
              alt="Logo Luksoft"
              width={100}
              height={50}
              priority
              className={styles.imageLogo}
            />
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className={styles.closeSidebar}
          >
            <X size={20} />
          </button>
        </div>

        <nav className={styles.nav}>
          {menuItems.map((item) => (
            <button
              key={item.href}
              onClick={() => {
                router.push(item.href);
                setIsSidebarOpen(false);
              }}
              className={styles.navItem}
            >
              <item.icon size={25} />
              <div>{item.label}</div>
            </button>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <div className={styles.userAvatar}>
              {getAvatarUrl() ? (
                <img 
                  key={`avatar-sidebar-${syncVersion}`} // Usar syncVersion para forçar update
                  src={getAvatarUrl()!} 
                  alt="Avatar" 
                  className={styles.avatarImage}
                />
              ) : (
                <User size={10} />
              )}
            </div>
            <div className={styles.userDetails}>
              <p className={styles.userName}>{user.name}</p>
              <p className={styles.userRole}>
                {userRole === 'admin' ? 'Administrador' : 'Funcionário'}
              </p>
            </div>
          </div>
          
          <button onClick={handleLogout} className={styles.logoutButton}>
            <LogOut size={10} />
            <div>Sair</div>
          </button>
        </div>
      </aside>

      {/* Overlay para mobile */}
      {isSidebarOpen && (
        <div className={styles.overlay}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Modal do Calendário */}
      {isCalendarOpen && (
        <div className={styles.calendarModal} onClick={() => setIsCalendarOpen(false)}>
          <div className={styles.calendarContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.calendarHeader}>
              <button onClick={() => changeMonth('prev')} className={styles.calendarNavButton}>
                <ChevronLeft size={10} />
              </button>
              <h3 className={styles.calendarTitle}>
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h3>
              <button onClick={() => changeMonth('next')} className={styles.calendarNavButton}>
                <ChevronRight size={10} />
              </button>
            </div>
            
            <div className={styles.calendarWeekdays}>
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
                <div key={day} className={styles.calendarWeekday}>{day}</div>
              ))}
            </div>
            
            <div className={styles.calendarGrid}>
              {renderCalendarDays()}
            </div>
            
            {selectedDate && (
              <div className={styles.calendarSelectedDate}>
                Data selecionada: {selectedDate.toLocaleDateString('pt-BR')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Conteúdo principal */}
      <div className={styles.main}>
        {/* Header */}
        <header className={styles.header}>
          <button
            onClick={() => setIsSidebarOpen(true)}
            className={styles.menuButton}
          >
            <Menu size={10} />
          </button>

          <div className={styles.headerActions}>
            {/* Data e Hora */}
            <div className={styles.dateTimeDisplay}>
              <div className={styles.dateTimeText}>
                {isMounted ? (
                  currentTime.split('\n').map((line, index) => (
                    <div key={index}>{line}</div>
                  ))
                ) : (
                  <div>Carregando...</div>
                )}
              </div>
            </div>

            {/* Calendário */}
            <button 
              className={styles.calendarButton}
              onClick={() => setIsCalendarOpen(true)}
              title="Abrir calendário"
            >
              <Calendar size={10} />
            </button>

            {/* Notificações */}
            <button 
              className={styles.notificationButton}
              title="Ver notificações"
            >
              <Bell size={10} />
              {getUnreadNotificationCount() > 0 && (
                <div className={styles.notificationBadge}>
                  {getUnreadNotificationCount()}
                </div>
              )}
            </button>

            {/* Badge do usuário */}
            <div className={styles.userBadge}>
              <div className={styles.userAvatarSmall}>
                {getAvatarUrl() ? (
                  <img 
                    key={`avatar-header-${syncVersion}`} // Usar syncVersion para forçar update
                    src={getAvatarUrl()!} 
                    alt="Avatar" 
                    className={styles.avatarImage}
                  />
                ) : (
                  <User size={10} />
                )}
              </div>
              <div className={styles.userNameSmall}>{user.name}</div>
            </div>
          </div>
        </header>

        {/* Conteúdo */}
        <main className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
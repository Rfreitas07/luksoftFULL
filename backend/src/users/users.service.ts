/* eslint-disable prettier/prettier */
import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not } from 'typeorm';
import { User } from './entities/user.entity';
import { UpdateProfileDto } from './update-profile.dto';
import { SaveTimesheetDto } from './timesheet.dto';
import { UpdateWeekStatusDto } from './week-status.dto';
import { AdminTimesheetActionDto } from './admin-timesheet-action.dto';
import * as bcrypt from 'bcryptjs';

// Interfaces para os novos métodos
export interface TimesheetListItem {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  weekStart: string;
  weekEnd: string;
  totalMinutes: number;
  status: string;
  submittedAt?: Date;
  adminComment?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(userData: Partial<User>): Promise<User> {
    const user = this.usersRepository.create(userData);
    return this.usersRepository.save(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findById(id: number): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async updateAvatar(email: string, avatarPath: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { email } });
    
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    user.avatar = avatarPath;
    
    return await this.usersRepository.save(user);
  }

  async updateProfile(
    userId: number, 
    updateData: UpdateProfileDto, 
    requestUserId: number, 
    requestUserRole: string
  ): Promise<User> {
    if (userId !== requestUserId && requestUserRole !== 'admin') {
      throw new ForbiddenException('Você não tem permissão para editar este perfil');
    }

    const user = await this.usersRepository.findOne({ where: { id: userId } });
    
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    Object.assign(user, updateData);
    
    return await this.usersRepository.save(user);
  }

  async getProfile(userId: number, requestUserId: number, requestUserRole: string): Promise<User> {
    if (userId !== requestUserId && requestUserRole !== 'admin') {
      throw new ForbiddenException('Você não tem permissão para ver este perfil');
    }

    const user = await this.usersRepository.findOne({ 
      where: { id: userId },
      select: [
        'id', 'email', 'name', 'avatar', 'birthDate', 'cpf', 
        'phone', 'whatsapp', 'street', 'city', 'state', 
        'zipCode', 'department', 'position', 'role', 'createdAt'
      ]
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return user;
  }

  async savePasswordResetToken(userId: number, hashedToken: string, expiresAt: Date): Promise<void> {
    await this.usersRepository.update(userId, {
      passwordResetToken: hashedToken,
      passwordResetExpires: expiresAt
    });
  }

  async findByPasswordResetToken(token: string): Promise<User | null> {
    const users = await this.usersRepository.find({
      where: { 
        passwordResetToken: Not(IsNull())
      },
      select: ['id', 'passwordResetToken', 'passwordResetExpires']
    });

    for (const user of users) {
      if (user.passwordResetToken && await bcrypt.compare(token, user.passwordResetToken)) {
        return await this.usersRepository.findOne({ where: { id: user.id } });
      }
    }

    return null;
  }

  async updatePasswordAndClearToken(userId: number, hashedPassword: string): Promise<void> {
    await this.usersRepository.update(userId, {
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetExpires: undefined,
      lastPasswordChange: new Date(),
      isFirstAccess: false
    });
  }

  async updatePasswordAfterChange(userId: number, hashedPassword: string): Promise<void> {
    await this.usersRepository.update(userId, {
      password: hashedPassword,
      lastPasswordChange: new Date(),
      isFirstAccess: false
    });
  }

  private validateDate(dateString: string): void {
    const inputDate = new Date(dateString);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    inputDate.setHours(0, 0, 0, 0);
      
    if (inputDate >= tomorrow) {
      throw new BadRequestException('Não é possível lançar horas para datas futuras (a partir de amanhã)');
    }
  }

  private formatMinutes(minutes: number): string {
    if (minutes === 0) return '0min';
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (hours > 0 && remainingMinutes > 0) {
      return `${hours}h ${remainingMinutes}min`;
    } else if (hours > 0) {
      return `${hours}h`;
    } else {
      return `${remainingMinutes}min`;
    }
  }

  async saveTimesheet(userId: number, data: SaveTimesheetDto): Promise<any> {
    this.validateDate(data.date);

    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const currentData = user.timesheetData || {};
    const dayData = currentData[data.date] || {};
    
    let dailyTotal = 0;
    Object.keys(dayData).forEach(project => {
      if (project !== data.projectName) {
        dailyTotal += dayData[project] || 0;
      }
    });

    if (dailyTotal + data.minutes > 1440) {
      throw new BadRequestException(`Limite diário excedido. Já possui ${this.formatMinutes(dailyTotal)} lançado hoje`);
    }

    if (!currentData[data.date]) {
      currentData[data.date] = {};
    }
    currentData[data.date][data.projectName] = data.minutes;

    await this.usersRepository.update({ id: userId }, {
      timesheetData: currentData,
    });

    return {
      date: data.date,
      projectName: data.projectName,
      minutes: data.minutes,
      formattedTime: this.formatMinutes(data.minutes),
      success: true
    };
  }

  async getWeekTimesheet(userId: number): Promise<any> {
    return this.getWeekTimesheetWithOffset(userId, 0);
  }

  async getWeekTimesheetWithOffset(userId: number, weekOffset: number = 0): Promise<any> {
    console.log('🕐 Data/hora do servidor:', new Date().toISOString());
  console.log('🕐 Data local Brasil:', new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }));
    const user = await this.usersRepository.findOne({ 
      where: { id: userId },
      select: ['id', 'email', 'timesheetData', 'weekStatus', 'weekComments']
    });
    
    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const today = new Date();
    const weekStart = new Date(today);
    const day = weekStart.getDay();
    const diff = weekStart.getDate() - day + (day === 0 ? -6 : 1);
    weekStart.setDate(diff + (weekOffset * 7));
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekEndStr = weekEnd.toISOString().split('T')[0];

    const timesheetData = user.timesheetData || {};
    const weekStatus = user.weekStatus || {};
    const currentWeekStatus = weekStatus[weekStartStr] || 'draft';
    
    const weekData: any[] = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayData = timesheetData[dateStr] || {};
      
      weekData.push({
        date: dateStr,
        projects: dayData
      });
    }
const weekComments = user.weekComments || {}; 
console.log('🔍 weekComments para', weekStartStr, ':', weekComments[weekStartStr]); // 🆕 DEBUG
    return {
      weekStart: weekStartStr,
      weekEnd: weekEndStr,
      weekStatus: currentWeekStatus,
      adminComment: weekComments[weekStartStr]?.comment,
      data: weekData
    };
  }

async updateWeekStatus(userId: number, data: UpdateWeekStatusDto, requestUserRole: string): Promise<any> {
  const user = await this.usersRepository.findOne({ where: { id: userId } });
  
  if (!user) {
    throw new NotFoundException('Usuário não encontrado');
  }

  if (data.status === 'locked' && requestUserRole !== 'admin') {
    throw new ForbiddenException('Apenas administradores podem bloquear semanas');
  }

  const weekStatus = user.weekStatus || {};
  const weekComments = user.weekComments || {};
  
  // 🆕 NOVO: Salvar data de envio na primeira vez que submeter
  if (data.status === 'submitted' && weekStatus[data.weekStart] !== 'submitted') {
    if (!weekComments[data.weekStart]) {
      weekComments[data.weekStart] = {};
    }
    weekComments[data.weekStart].submittedAt = new Date();
     console.log('📅 Salvando submittedAt:', weekComments[data.weekStart].submittedAt);
  }
  
  weekStatus[data.weekStart] = data.status;

  await this.usersRepository.update({ id: userId }, {
    weekStatus: weekStatus,
    weekComments: weekComments, // 🆕 Salvar também os comentários
  });

  return {
    weekStart: data.weekStart,
    status: data.status,
    success: true
  };
}
  // ==================== NOVOS MÉTODOS PARA ADMIN ====================

  // 1. Estatísticas de timesheets
  async getTimesheetStatistics(): Promise<{ submitted: number; returned: number; rejected: number }> {
    const users = await this.usersRepository.find({
      select: ['id', 'weekStatus']
    });

    let submitted = 0;
    let returned = 0;
    let rejected = 0;

    users.forEach(user => {
      if (user.weekStatus) {
        Object.values(user.weekStatus).forEach((status: string) => {
          if (status === 'submitted') submitted++;
          if (status === 'returned') returned++;
          if (status === 'rejected') rejected++;
        });
      }
    });

    return { submitted, returned, rejected };
  }

  // 2. Listar timesheets com filtros
  async getAdminTimesheetList(filters: { 
    status?: string; 
    userId?: number; 
    weekStart?: string;
  }): Promise<TimesheetListItem[]> {
    const users = await this.usersRepository.find({
      select: ['id', 'name', 'email', 'timesheetData', 'weekStatus', 'weekComments']
    });

    const results: TimesheetListItem[] = [];

    users.forEach(user => {
      if (filters.userId && user.id !== filters.userId) return;

      const weekStatus = user.weekStatus || {};
      const weekComments = user.weekComments || {};
      const timesheetData = user.timesheetData || {};

      Object.keys(weekStatus).forEach(weekStartStr => {
        const status = weekStatus[weekStartStr];

        if (filters.status && status !== filters.status) return;
        if (filters.weekStart && weekStartStr !== filters.weekStart) return;

        // Calcular total de minutos da semana
        let totalMinutes = 0;
        const weekStart = new Date(weekStartStr);
        for (let i = 0; i < 7; i++) {
          const date = new Date(weekStart);
          date.setDate(weekStart.getDate() + i);
          const dateStr = date.toISOString().split('T')[0];
          const dayData = timesheetData[dateStr] || {};
          Object.values(dayData).forEach((minutes: number) => {
            totalMinutes += minutes;
          });
        }

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        const comment = weekComments[weekStartStr];

        results.push({
          id: user.id,
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          weekStart: weekStartStr,
          weekEnd: weekEnd.toISOString().split('T')[0],
          totalMinutes,
          status,
          adminComment: comment?.comment,
         submittedAt: comment?.submittedAt || comment?.updatedAt
        });
      });
    });
if (results.length > 0) {
  console.log('🔍 Primeiro resultado completo:', JSON.stringify(results[0], null, 2));
}
    return results.sort((a, b) => new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime());
  }

  // 3. Detalhes de um timesheet específico (para visualização do admin)
  async getTimesheetDetails(userId: number, weekStart: string): Promise<any> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      select: ['id', 'name', 'email', 'timesheetData', 'weekStatus', 'weekComments']
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const weekStartDate = new Date(weekStart);
    const weekEnd = new Date(weekStartDate);
    weekEnd.setDate(weekStartDate.getDate() + 6);

    const timesheetData = user.timesheetData || {};
    const weekStatus = user.weekStatus || {};
    const weekComments = user.weekComments || {};

    const weekData: any[] = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStartDate);
      date.setDate(weekStartDate.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayData = timesheetData[dateStr] || {};
      
      weekData.push({
        date: dateStr,
        projects: dayData
      });
    }

    return {
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      weekStart,
      weekEnd: weekEnd.toISOString().split('T')[0],
      weekStatus: weekStatus[weekStart] || 'draft',
      adminComment: weekComments[weekStart]?.comment,
      data: weekData
    };
  }

  // 4. Ação do admin (aprovar/devolver/reprovar)
  async adminTimesheetAction(actionDto: AdminTimesheetActionDto, adminEmail: string): Promise<any> {
    const user = await this.usersRepository.findOne({ 
      where: { id: actionDto.userId } 
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    const weekStatus = user.weekStatus || {};
    const weekComments = user.weekComments || {};

    // Atualizar status
    weekStatus[actionDto.weekStart] = actionDto.status;

    // Salvar comentário se fornecido
    if (actionDto.adminComment) {
  weekComments[actionDto.weekStart] = {
    ...weekComments[actionDto.weekStart], // 🆕 Mantém dados existentes (como submittedAt)
    comment: actionDto.adminComment,
    updatedAt: new Date(),
    updatedBy: adminEmail,
    action: actionDto.status
  };
  console.log('💬 Salvando comentário:', weekComments[actionDto.weekStart]);
}
console.log('📝 weekComments antes de salvar:', weekComments); // 🆕
  console.log('📝 weekStatus antes de salvar:', weekStatus); // 🆕

    await this.usersRepository.update({ id: actionDto.userId }, {
      weekStatus,
      weekComments
    });
console.log('✅ Dados salvos no banco'); // 🆕
    return {
      success: true,
      userId: actionDto.userId,
      weekStart: actionDto.weekStart,
      status: actionDto.status,
      message: `Timesheet ${actionDto.status === 'approved' ? 'aprovado' : actionDto.status === 'returned' ? 'devolvido' : 'reprovado'} com sucesso`
    };
  }
}
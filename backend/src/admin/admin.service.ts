import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async getAllUsers(page: number = 1, limit: number = 20): Promise<any> {
    const skip = (page - 1) * limit;

    const [users, total] = await this.usersRepository.findAndCount({
      select: [
        'id', 'email', 'name', 'avatar', 'birthDate', 'cpf',
        'phone', 'whatsapp', 'street', 'city', 'state',
        'zipCode', 'department', 'position', 'role', 'isActive', 'createdAt'
      ],
      skip,
      take: limit,
      order: { createdAt: 'DESC' }
    });

    return {
      users,
      total,
      pages: Math.ceil(total / limit),
      currentPage: page
    };
  }

  async getUserById(userId: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      select: [
        'id', 'email', 'name', 'avatar', 'birthDate', 'cpf',
        'phone', 'whatsapp', 'street', 'city', 'state',
        'zipCode', 'department', 'position', 'role', 'isActive', 'createdAt'
      ]
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return user;
  }

  async createUser(data: Partial<User>): Promise<User> {
    // Verificar se email já existe
    const existingUser = await this.usersRepository.findOne({
      where: { email: data.email }
    });

    if (existingUser) {
      throw new BadRequestException('Email já cadastrado');
    }

    // Senha padrão: 123456
    const hashedPassword = await bcrypt.hash('123456', 10);

    const user = this.usersRepository.create({
      ...data,
      password: hashedPassword,
      isActive: true,
      isFirstAccess: true
    });

    await this.usersRepository.save(user);

    // Buscar usuário sem a senha
    const savedUser = await this.usersRepository.findOne({
      where: { id: user.id },
      select: [
        'id', 'email', 'name', 'avatar', 'birthDate', 'cpf',
        'phone', 'whatsapp', 'street', 'city', 'state',
        'zipCode', 'department', 'position', 'role', 'isActive', 'createdAt'
      ]
    });

    if (!savedUser) {
      throw new NotFoundException('Erro ao criar usuário');
    }

    return savedUser;
  }

  async updateUser(userId: number, data: Partial<User>): Promise<User> {
    const user = await this.getUserById(userId);

    // Se for alterar email, verificar se já existe
    if (data.email && data.email !== user.email) {
      const existingUser = await this.usersRepository.findOne({
        where: { email: data.email }
      });

      if (existingUser) {
        throw new BadRequestException('Email já cadastrado');
      }
    }

    Object.assign(user, data);
    await this.usersRepository.save(user);

    // Buscar usuário atualizado sem a senha
    const updatedUser = await this.usersRepository.findOne({
      where: { id: userId },
      select: [
        'id', 'email', 'name', 'avatar', 'birthDate', 'cpf',
        'phone', 'whatsapp', 'street', 'city', 'state',
        'zipCode', 'department', 'position', 'role', 'isActive', 'createdAt'
      ]
    });

    if (!updatedUser) {
      throw new NotFoundException('Erro ao atualizar usuário');
    }

    return updatedUser;
  }

  async updateUserRole(userId: number, role: 'admin' | 'user'): Promise<any> {
    const user = await this.getUserById(userId);

    user.role = role;
    await this.usersRepository.save(user);

    return {
      message: `Role atualizada para ${role} com sucesso`
    };
  }

  async updateUserStatus(userId: number, isActive: boolean): Promise<any> {
    const user = await this.getUserById(userId);

    user.isActive = isActive;
    await this.usersRepository.save(user);

    return {
      message: `Usuário ${isActive ? 'ativado' : 'desativado'} com sucesso`
    };
  }

  async resetUserPassword(userId: number): Promise<any> {
    const user = await this.getUserById(userId);

    const hashedPassword = await bcrypt.hash('123456', 10);
    user.password = hashedPassword;
    user.isFirstAccess = true;

    await this.usersRepository.save(user);

    return {
      message: 'Senha resetada para 123456 com sucesso'
    };
  }
}
import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { UserWeekProject } from './entities/user-week-project.entity';
import { User } from '../users/entities/user.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ManageWeekProjectsDto } from './dto/manage-week-projects.dto';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private projectsRepository: Repository<Project>,
    @InjectRepository(UserWeekProject)
    private userWeekProjectsRepository: Repository<UserWeekProject>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  // ==================== CRUD PROJETOS (Admin) ====================

  async create(createProjectDto: CreateProjectDto): Promise<Project> {
    // Verificar se já existe projeto com mesmo nome
    const existingByName = await this.projectsRepository.findOne({
      where: { name: createProjectDto.name },
    });

    if (existingByName) {
      throw new ConflictException('Já existe um projeto com este nome');
    }

    // Verificar se já existe projeto com mesmo código (se fornecido)
    if (createProjectDto.code) {
      const existingByCode = await this.projectsRepository.findOne({
        where: { code: createProjectDto.code },
      });

      if (existingByCode) {
        throw new ConflictException('Já existe um projeto com este código');
      }
    }

    const project = this.projectsRepository.create(createProjectDto);
    return await this.projectsRepository.save(project);
  }

  async findAll(): Promise<Project[]> {
    return await this.projectsRepository.find({
      order: { name: 'ASC' },
    });
  }

  async findActive(): Promise<Project[]> {
    return await this.projectsRepository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Project> {
    const project = await this.projectsRepository.findOne({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('Projeto não encontrado');
    }

    return project;
  }

  async update(id: number, updateProjectDto: UpdateProjectDto): Promise<Project> {
    const project = await this.findOne(id);

    // Verificar conflito de nome (se mudou)
    if (updateProjectDto.name && updateProjectDto.name !== project.name) {
      const existingByName = await this.projectsRepository.findOne({
        where: { name: updateProjectDto.name },
      });

      if (existingByName) {
        throw new ConflictException('Já existe um projeto com este nome');
      }
    }

    // Verificar conflito de código (se mudou e foi fornecido)
    if (updateProjectDto.code && updateProjectDto.code !== project.code) {
      const existingByCode = await this.projectsRepository.findOne({
        where: { code: updateProjectDto.code },
      });

      if (existingByCode) {
        throw new ConflictException('Já existe um projeto com este código');
      }
    }

    Object.assign(project, updateProjectDto);
    return await this.projectsRepository.save(project);
  }

  async remove(id: number): Promise<void> {
    const project = await this.findOne(id);

    // Verificar se há usuários com esse projeto em alguma semana
    const hasUsers = await this.userWeekProjectsRepository.findOne({
      where: { projectId: id },
    });

    if (hasUsers) {
      throw new BadRequestException(
        'Não é possível excluir este projeto pois há usuários trabalhando nele. Desative o projeto ao invés de excluir.'
      );
    }

    await this.projectsRepository.remove(project);
  }

  async toggleActive(id: number): Promise<Project> {
    const project = await this.findOne(id);
    project.isActive = !project.isActive;
    return await this.projectsRepository.save(project);
  }

  // ==================== USUÁRIOS TRABALHANDO NO PROJETO ====================

  async getUsersInProject(projectId: number): Promise<any[]> {
    await this.findOne(projectId); // Verifica se projeto existe

    const userWeekProjects = await this.userWeekProjectsRepository.find({
      where: { projectId },
      relations: ['user'],
      order: { weekStart: 'DESC' },
    });

    // Agrupar por usuário e pegar a semana mais recente
    const usersMap = new Map();

    for (const uwp of userWeekProjects) {
      if (!usersMap.has(uwp.userId)) {
        usersMap.set(uwp.userId, {
          userId: uwp.user.id,
          userName: uwp.user.name,
          userEmail: uwp.user.email,
          lastWeek: uwp.weekStart,
        });
      }
    }

    return Array.from(usersMap.values());
  }

  // ==================== PROJETOS DO USUÁRIO POR SEMANA ====================

  async getUserWeekProjects(userId: number, weekStart: string): Promise<Project[]> {
    const userWeekProjects = await this.userWeekProjectsRepository.find({
      where: { 
        userId,
        weekStart: new Date(weekStart),
      },
      relations: ['project'],
    });

    return userWeekProjects.map(uwp => uwp.project);
  }

  async setUserWeekProjects(userId: number, dto: ManageWeekProjectsDto): Promise<Project[]> {
    const { weekStart, projectIds } = dto;

    // Verificar se todos os projetos existem e estão ativos
    const projects = await this.projectsRepository.findByIds(projectIds);

    if (projects.length !== projectIds.length) {
      throw new BadRequestException('Um ou mais projetos não foram encontrados');
    }

    const inactiveProjects = projects.filter(p => !p.isActive);
    if (inactiveProjects.length > 0) {
      throw new BadRequestException('Não é possível adicionar projetos inativos');
    }

    // Remover projetos anteriores da semana
    await this.userWeekProjectsRepository.delete({
      userId,
      weekStart: new Date(weekStart),
    });

    // Adicionar novos projetos
    const userWeekProjects = projectIds.map(projectId => 
      this.userWeekProjectsRepository.create({
        userId,
        projectId,
        weekStart: new Date(weekStart),
      })
    );

    await this.userWeekProjectsRepository.save(userWeekProjects);

    // Retornar lista atualizada
    return await this.getUserWeekProjects(userId, weekStart);
  }

  async addProjectToUserWeek(userId: number, projectId: number, weekStart: string): Promise<void> {
    const project = await this.findOne(projectId);

    if (!project.isActive) {
      throw new BadRequestException('Não é possível adicionar um projeto inativo');
    }

    // Verificar se já existe
    const existing = await this.userWeekProjectsRepository.findOne({
      where: {
        userId,
        projectId,
        weekStart: new Date(weekStart),
      },
    });

    if (existing) {
      throw new ConflictException('Este projeto já está adicionado nesta semana');
    }

    const userWeekProject = this.userWeekProjectsRepository.create({
      userId,
      projectId,
      weekStart: new Date(weekStart),
    });

    await this.userWeekProjectsRepository.save(userWeekProject);
  }

  async removeProjectFromUserWeek(userId: number, projectId: number, weekStart: string): Promise<void> {
    const result = await this.userWeekProjectsRepository.delete({
      userId,
      projectId,
      weekStart: new Date(weekStart),
    });

    if (result.affected === 0) {
      throw new NotFoundException('Projeto não encontrado nesta semana');
    }
  }
}
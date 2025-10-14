"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const project_entity_1 = require("./entities/project.entity");
const user_week_project_entity_1 = require("./entities/user-week-project.entity");
const user_entity_1 = require("../users/entities/user.entity");
let ProjectsService = class ProjectsService {
    projectsRepository;
    userWeekProjectsRepository;
    usersRepository;
    constructor(projectsRepository, userWeekProjectsRepository, usersRepository) {
        this.projectsRepository = projectsRepository;
        this.userWeekProjectsRepository = userWeekProjectsRepository;
        this.usersRepository = usersRepository;
    }
    async create(createProjectDto) {
        const existingByName = await this.projectsRepository.findOne({
            where: { name: createProjectDto.name },
        });
        if (existingByName) {
            throw new common_1.ConflictException('Já existe um projeto com este nome');
        }
        if (createProjectDto.code) {
            const existingByCode = await this.projectsRepository.findOne({
                where: { code: createProjectDto.code },
            });
            if (existingByCode) {
                throw new common_1.ConflictException('Já existe um projeto com este código');
            }
        }
        const project = this.projectsRepository.create(createProjectDto);
        return await this.projectsRepository.save(project);
    }
    async findAll() {
        return await this.projectsRepository.find({
            order: { name: 'ASC' },
        });
    }
    async findActive() {
        return await this.projectsRepository.find({
            where: { isActive: true },
            order: { name: 'ASC' },
        });
    }
    async findOne(id) {
        const project = await this.projectsRepository.findOne({
            where: { id },
        });
        if (!project) {
            throw new common_1.NotFoundException('Projeto não encontrado');
        }
        return project;
    }
    async update(id, updateProjectDto) {
        const project = await this.findOne(id);
        if (updateProjectDto.name && updateProjectDto.name !== project.name) {
            const existingByName = await this.projectsRepository.findOne({
                where: { name: updateProjectDto.name },
            });
            if (existingByName) {
                throw new common_1.ConflictException('Já existe um projeto com este nome');
            }
        }
        if (updateProjectDto.code && updateProjectDto.code !== project.code) {
            const existingByCode = await this.projectsRepository.findOne({
                where: { code: updateProjectDto.code },
            });
            if (existingByCode) {
                throw new common_1.ConflictException('Já existe um projeto com este código');
            }
        }
        Object.assign(project, updateProjectDto);
        return await this.projectsRepository.save(project);
    }
    async remove(id) {
        const project = await this.findOne(id);
        const hasUsers = await this.userWeekProjectsRepository.findOne({
            where: { projectId: id },
        });
        if (hasUsers) {
            throw new common_1.BadRequestException('Não é possível excluir este projeto pois há usuários trabalhando nele. Desative o projeto ao invés de excluir.');
        }
        await this.projectsRepository.remove(project);
    }
    async toggleActive(id) {
        const project = await this.findOne(id);
        project.isActive = !project.isActive;
        return await this.projectsRepository.save(project);
    }
    async getUsersInProject(projectId) {
        await this.findOne(projectId);
        const userWeekProjects = await this.userWeekProjectsRepository.find({
            where: { projectId },
            relations: ['user'],
            order: { weekStart: 'DESC' },
        });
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
    async getUserWeekProjects(userId, weekStart) {
        const userWeekProjects = await this.userWeekProjectsRepository.find({
            where: {
                userId,
                weekStart: new Date(weekStart),
            },
            relations: ['project'],
        });
        return userWeekProjects.map(uwp => uwp.project);
    }
    async setUserWeekProjects(userId, dto) {
        const { weekStart, projectIds } = dto;
        const projects = await this.projectsRepository.findByIds(projectIds);
        if (projects.length !== projectIds.length) {
            throw new common_1.BadRequestException('Um ou mais projetos não foram encontrados');
        }
        const inactiveProjects = projects.filter(p => !p.isActive);
        if (inactiveProjects.length > 0) {
            throw new common_1.BadRequestException('Não é possível adicionar projetos inativos');
        }
        await this.userWeekProjectsRepository.delete({
            userId,
            weekStart: new Date(weekStart),
        });
        const userWeekProjects = projectIds.map(projectId => this.userWeekProjectsRepository.create({
            userId,
            projectId,
            weekStart: new Date(weekStart),
        }));
        await this.userWeekProjectsRepository.save(userWeekProjects);
        return await this.getUserWeekProjects(userId, weekStart);
    }
    async addProjectToUserWeek(userId, projectId, weekStart) {
        const project = await this.findOne(projectId);
        if (!project.isActive) {
            throw new common_1.BadRequestException('Não é possível adicionar um projeto inativo');
        }
        const existing = await this.userWeekProjectsRepository.findOne({
            where: {
                userId,
                projectId,
                weekStart: new Date(weekStart),
            },
        });
        if (existing) {
            throw new common_1.ConflictException('Este projeto já está adicionado nesta semana');
        }
        const userWeekProject = this.userWeekProjectsRepository.create({
            userId,
            projectId,
            weekStart: new Date(weekStart),
        });
        await this.userWeekProjectsRepository.save(userWeekProject);
    }
    async removeProjectFromUserWeek(userId, projectId, weekStart) {
        const result = await this.userWeekProjectsRepository.delete({
            userId,
            projectId,
            weekStart: new Date(weekStart),
        });
        if (result.affected === 0) {
            throw new common_1.NotFoundException('Projeto não encontrado nesta semana');
        }
    }
};
exports.ProjectsService = ProjectsService;
exports.ProjectsService = ProjectsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(project_entity_1.Project)),
    __param(1, (0, typeorm_1.InjectRepository)(user_week_project_entity_1.UserWeekProject)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ProjectsService);
//# sourceMappingURL=projects.service.js.map
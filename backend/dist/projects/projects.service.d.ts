import { Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { UserWeekProject } from './entities/user-week-project.entity';
import { User } from '../users/entities/user.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ManageWeekProjectsDto } from './dto/manage-week-projects.dto';
export declare class ProjectsService {
    private projectsRepository;
    private userWeekProjectsRepository;
    private usersRepository;
    constructor(projectsRepository: Repository<Project>, userWeekProjectsRepository: Repository<UserWeekProject>, usersRepository: Repository<User>);
    create(createProjectDto: CreateProjectDto): Promise<Project>;
    findAll(): Promise<Project[]>;
    findActive(): Promise<Project[]>;
    findOne(id: number): Promise<Project>;
    update(id: number, updateProjectDto: UpdateProjectDto): Promise<Project>;
    remove(id: number): Promise<void>;
    toggleActive(id: number): Promise<Project>;
    getUsersInProject(projectId: number): Promise<any[]>;
    getUserWeekProjects(userId: number, weekStart: string): Promise<Project[]>;
    setUserWeekProjects(userId: number, dto: ManageWeekProjectsDto): Promise<Project[]>;
    addProjectToUserWeek(userId: number, projectId: number, weekStart: string): Promise<void>;
    removeProjectFromUserWeek(userId: number, projectId: number, weekStart: string): Promise<void>;
}

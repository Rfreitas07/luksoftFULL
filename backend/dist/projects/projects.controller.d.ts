import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ManageWeekProjectsDto } from './dto/manage-week-projects.dto';
export declare class ProjectsController {
    private readonly projectsService;
    constructor(projectsService: ProjectsService);
    create(createProjectDto: CreateProjectDto): Promise<import("./entities/project.entity").Project>;
    findAll(): Promise<import("./entities/project.entity").Project[]>;
    findActive(): Promise<import("./entities/project.entity").Project[]>;
    findOne(id: number): Promise<import("./entities/project.entity").Project>;
    update(id: number, updateProjectDto: UpdateProjectDto): Promise<import("./entities/project.entity").Project>;
    remove(id: number): Promise<void>;
    toggleActive(id: number): Promise<import("./entities/project.entity").Project>;
    getUsersInProject(id: number): Promise<any[]>;
    getUserWeekProjects(req: any, weekStart: string): Promise<import("./entities/project.entity").Project[]>;
    setUserWeekProjects(req: any, dto: ManageWeekProjectsDto): Promise<import("./entities/project.entity").Project[]>;
    addProjectToUserWeek(req: any, body: {
        projectId: number;
        weekStart: string;
    }): Promise<void>;
    removeProjectFromUserWeek(req: any, body: {
        projectId: number;
        weekStart: string;
    }): Promise<void>;
}

import { User } from '../../users/entities/user.entity';
import { Project } from './project.entity';
export declare class UserWeekProject {
    id: number;
    userId: number;
    user: User;
    weekStart: Date;
    projectId: number;
    project: Project;
    createdAt: Date;
}

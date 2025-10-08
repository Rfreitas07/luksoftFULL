import { UsersService } from './users.service';
import { AdminTimesheetActionDto } from './admin-timesheet-action.dto';
export declare class AdminTimesheetsController {
    private readonly usersService;
    constructor(usersService: UsersService);
    private validateAdmin;
    getStatistics(req: any): Promise<{
        submitted: number;
        returned: number;
        rejected: number;
    }>;
    getTimesheetList(req: any, status?: string, userId?: string, weekStart?: string): Promise<import("./users.service").TimesheetListItem[]>;
    getTimesheetDetails(req: any, userId: number, weekStart: string): Promise<any>;
    timesheetAction(req: any, actionDto: AdminTimesheetActionDto): Promise<any>;
}

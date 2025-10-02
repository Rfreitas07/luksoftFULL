import { AdminService } from './admin.service';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
    private checkAdmin;
    getAllUsers(req: any, page?: number, limit?: number): Promise<any>;
    getUserById(req: any, id: number): Promise<import("../users/entities/user.entity").User>;
    createUser(req: any, userData: any): Promise<import("../users/entities/user.entity").User>;
    updateUser(req: any, id: number, userData: any): Promise<import("../users/entities/user.entity").User>;
    updateUserRole(req: any, id: number, role: 'admin' | 'user'): Promise<any>;
    updateUserStatus(req: any, id: number, isActive: boolean): Promise<any>;
    resetUserPassword(req: any, id: number): Promise<any>;
}

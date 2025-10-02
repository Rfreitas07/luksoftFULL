import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
export declare class AdminService {
    private usersRepository;
    constructor(usersRepository: Repository<User>);
    getAllUsers(page?: number, limit?: number): Promise<any>;
    getUserById(userId: number): Promise<User>;
    createUser(data: Partial<User>): Promise<User>;
    updateUser(userId: number, data: Partial<User>): Promise<User>;
    updateUserRole(userId: number, role: 'admin' | 'user'): Promise<any>;
    updateUserStatus(userId: number, isActive: boolean): Promise<any>;
    resetUserPassword(userId: number): Promise<any>;
}

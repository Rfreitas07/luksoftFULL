export declare class AdminTimesheetActionDto {
    userId: number;
    weekStart: string;
    status: 'approved' | 'returned' | 'rejected';
    adminComment?: string;
}

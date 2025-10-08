import { IsDateString, IsNotEmpty, IsString, IsIn, IsOptional, IsInt } from 'class-validator';

export class AdminTimesheetActionDto {
  @IsInt()
  @IsNotEmpty()
  userId: number;

  @IsDateString()
  @IsNotEmpty()
  weekStart: string;

  @IsString()
  @IsIn(['approved', 'returned', 'rejected'])
  status: 'approved' | 'returned' | 'rejected';

  @IsOptional()
  @IsString()
  adminComment?: string;
}
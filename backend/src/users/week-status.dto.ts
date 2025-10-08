import { IsDateString, IsNotEmpty, IsString, IsIn } from 'class-validator';

export class UpdateWeekStatusDto {
  @IsDateString()
  @IsNotEmpty()
  weekStart: string;

  @IsString()
  @IsIn(['draft', 'submitted', 'approved', 'returned', 'rejected', 'locked'])
status: 'draft' | 'submitted' | 'approved' | 'returned' | 'rejected' | 'locked';
}
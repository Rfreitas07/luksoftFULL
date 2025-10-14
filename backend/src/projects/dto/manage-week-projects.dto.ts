import { IsString, IsArray, IsInt, ArrayMinSize } from 'class-validator';

export class ManageWeekProjectsDto {
  @IsString()
  weekStart: string; // formato YYYY-MM-DD

  @IsArray()
  @IsInt({ each: true })
  @ArrayMinSize(1)
  projectIds: number[];
}
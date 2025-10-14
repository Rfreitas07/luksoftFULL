import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ManageWeekProjectsDto } from './dto/manage-week-projects.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // ==================== CRUD PROJETOS (Admin) ====================

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin')
  create(@Body() createProjectDto: CreateProjectDto) {
    return this.projectsService.create(createProjectDto);
  }

  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  @Get('active')
  findActive() {
    return this.projectsService.findActive();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(id, updateProjectDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.remove(id);
  }

  @Patch(':id/toggle-active')
  @UseGuards(RolesGuard)
  @Roles('admin')
  toggleActive(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.toggleActive(id);
  }

  // ==================== USUÁRIOS NO PROJETO ====================

  @Get(':id/users')
  @UseGuards(RolesGuard)
  @Roles('admin')
  getUsersInProject(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.getUsersInProject(id);
  }

  // ==================== PROJETOS DO USUÁRIO POR SEMANA ====================

  @Get('user/week')
  getUserWeekProjects(
    @Request() req,
    @Query('weekStart') weekStart: string,
  ) {
    return this.projectsService.getUserWeekProjects(req.user.userId, weekStart);
  }

  @Post('user/week')
  setUserWeekProjects(
    @Request() req,
    @Body() dto: ManageWeekProjectsDto,
  ) {
    return this.projectsService.setUserWeekProjects(req.user.userId, dto);
  }

  @Post('user/week/add')
  addProjectToUserWeek(
    @Request() req,
    @Body() body: { projectId: number; weekStart: string },
  ) {
    return this.projectsService.addProjectToUserWeek(
      req.user.userId,
      body.projectId,
      body.weekStart,
    );
  }

  @Delete('user/week/remove')
  removeProjectFromUserWeek(
    @Request() req,
    @Body() body: { projectId: number; weekStart: string },
  ) {
    return this.projectsService.removeProjectFromUserWeek(
      req.user.userId,
      body.projectId,
      body.weekStart,
    );
  }
}
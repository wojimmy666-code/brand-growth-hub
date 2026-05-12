import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ContentTaskQueryDto } from './dto/content-task-query.dto';
import { ContentTaskStatusDto } from './dto/content-task-status.dto';
import { CreateContentTaskDto } from './dto/create-content-task.dto';
import { GenerateContentDto } from './dto/generate-content.dto';
import { UpdateContentTaskDto } from './dto/update-content-task.dto';
import { ContentTasksService } from './content-tasks.service';

@Controller('projects/:projectId/content-tasks')
export class ContentTasksController {
  constructor(private readonly contentTasksService: ContentTasksService) {}

  @Get()
  list(@Param('projectId') projectId: string, @Query() query: ContentTaskQueryDto) {
    return this.contentTasksService.listByProjectId(projectId, query);
  }

  @Get(':taskId')
  get(@Param('projectId') projectId: string, @Param('taskId') taskId: string) {
    return this.contentTasksService.getById(projectId, taskId);
  }

  @Post()
  create(@Param('projectId') projectId: string, @Body() dto: CreateContentTaskDto) {
    return this.contentTasksService.create(projectId, dto);
  }

  @Patch(':taskId')
  update(@Param('projectId') projectId: string, @Param('taskId') taskId: string, @Body() dto: UpdateContentTaskDto) {
    return this.contentTasksService.update(projectId, taskId, dto);
  }

  @Post(':taskId/status')
  setStatus(@Param('projectId') projectId: string, @Param('taskId') taskId: string, @Body() dto: ContentTaskStatusDto) {
    return this.contentTasksService.setStatus(projectId, taskId, dto);
  }

  @Get(':taskId/versions')
  listVersions(@Param('projectId') projectId: string, @Param('taskId') taskId: string) {
    return this.contentTasksService.listVersions(projectId, taskId);
  }

  @Post(':taskId/versions/:versionId/activate')
  activateVersion(
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Param('versionId') versionId: string
  ) {
    return this.contentTasksService.activateVersion(projectId, taskId, versionId);
  }

  @Post(':taskId/generate')
  generate(@Param('projectId') projectId: string, @Param('taskId') taskId: string, @Body() dto: GenerateContentDto) {
    return this.contentTasksService.generate(projectId, taskId, dto);
  }
}

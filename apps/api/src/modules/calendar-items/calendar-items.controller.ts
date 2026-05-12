import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CalendarItemQueryDto } from './dto/calendar-item-query.dto';
import { CreateCalendarItemDto } from './dto/create-calendar-item.dto';
import { UpdateCalendarItemDto } from './dto/update-calendar-item.dto';
import { CalendarItemsService } from './calendar-items.service';

@Controller('projects/:projectId/calendar-items')
export class CalendarItemsController {
  constructor(private readonly calendarItemsService: CalendarItemsService) {}

  @Get()
  list(@Param('projectId') projectId: string, @Query() query: CalendarItemQueryDto) {
    return this.calendarItemsService.listByProjectId(projectId, query);
  }

  @Get(':itemId')
  get(@Param('projectId') projectId: string, @Param('itemId') itemId: string) {
    return this.calendarItemsService.getById(projectId, itemId);
  }

  @Post()
  create(@Param('projectId') projectId: string, @Body() dto: CreateCalendarItemDto) {
    return this.calendarItemsService.create(projectId, dto);
  }

  @Patch(':itemId')
  update(@Param('projectId') projectId: string, @Param('itemId') itemId: string, @Body() dto: UpdateCalendarItemDto) {
    return this.calendarItemsService.update(projectId, itemId, dto);
  }

  @Post(':itemId/status')
  setStatus(@Param('projectId') projectId: string, @Param('itemId') itemId: string, @Body('status') status: string) {
    return this.calendarItemsService.setStatus(projectId, itemId, status);
  }
}

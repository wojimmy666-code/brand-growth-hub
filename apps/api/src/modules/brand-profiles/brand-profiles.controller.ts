import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { UpsertBrandProfileDto } from './dto/upsert-brand-profile.dto';
import { BrandProfilesService } from './brand-profiles.service';

@Controller('projects/:projectId/brand-profile')
export class BrandProfilesController {
  constructor(private readonly brandProfilesService: BrandProfilesService) {}

  @Get()
  get(@Param('projectId') projectId: string) {
    return this.brandProfilesService.getByProjectId(projectId);
  }

  @Put()
  upsert(@Param('projectId') projectId: string, @Body() dto: UpsertBrandProfileDto) {
    return this.brandProfilesService.upsertByProjectId(projectId, dto);
  }
}

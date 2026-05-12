import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CreateSocialAccountDto } from './dto/create-social-account.dto';
import { UpdateSocialAccountDto } from './dto/update-social-account.dto';
import { SocialAccountsService } from './social-accounts.service';

@Controller('projects/:projectId/accounts')
export class SocialAccountsController {
  constructor(private readonly socialAccountsService: SocialAccountsService) {}

  @Get()
  list(@Param('projectId') projectId: string) {
    return this.socialAccountsService.listByProjectId(projectId);
  }

  @Post()
  create(@Param('projectId') projectId: string, @Body() dto: CreateSocialAccountDto) {
    return this.socialAccountsService.create(projectId, dto);
  }

  @Patch(':accountId')
  update(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: UpdateSocialAccountDto
  ) {
    return this.socialAccountsService.update(projectId, accountId, dto);
  }

  @Post(':accountId/deactivate')
  deactivate(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.socialAccountsService.deactivate(projectId, accountId);
  }
}

import { Body, Controller, Param, Post } from '@nestjs/common';
import { AccountIntelligenceService } from './account-intelligence.service';
import { ResolveAccountUrlDto } from './dto/resolve-account-url.dto';

@Controller('projects/:projectId/account-intelligence')
export class ProjectAccountIntelligenceController {
  constructor(private readonly accountIntelligenceService: AccountIntelligenceService) {}

  @Post('resolve')
  resolve(@Param('projectId') projectId: string, @Body() dto: ResolveAccountUrlDto) {
    return this.accountIntelligenceService.resolveAccountUrl(projectId, dto);
  }
}

import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { AccountIntelligenceService } from './account-intelligence.service';
import { AnalyzeAccountDto } from './dto/analyze-account.dto';
import { CreateCompetitorAccountDto } from './dto/create-competitor-account.dto';
import { GenerateOperationPlanDto } from './dto/generate-operation-plan.dto';
import { UpsertAccountSnapshotDto } from './dto/upsert-account-snapshot.dto';
import { UpdateCompetitorAccountDto } from './dto/update-competitor-account.dto';

@Controller('projects/:projectId/accounts/:accountId/intelligence')
export class AccountIntelligenceController {
  constructor(private readonly accountIntelligenceService: AccountIntelligenceService) {}

  @Get()
  getDashboard(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.accountIntelligenceService.getDashboard(projectId, accountId);
  }

  @Post('sync')
  sync(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: UpsertAccountSnapshotDto
  ) {
    return this.accountIntelligenceService.syncAccount(projectId, accountId, dto);
  }

  @Get('snapshots')
  listSnapshots(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.accountIntelligenceService.listSnapshots(projectId, accountId);
  }

  @Post('snapshots')
  createSnapshot(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: UpsertAccountSnapshotDto
  ) {
    return this.accountIntelligenceService.createSnapshot(projectId, accountId, dto);
  }

  @Get('competitors')
  listCompetitors(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.accountIntelligenceService.listCompetitors(projectId, accountId);
  }

  @Post('competitors')
  createCompetitor(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: CreateCompetitorAccountDto
  ) {
    return this.accountIntelligenceService.createCompetitor(projectId, accountId, dto);
  }

  @Patch('competitors/:competitorId')
  updateCompetitor(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Param('competitorId') competitorId: string,
    @Body() dto: UpdateCompetitorAccountDto
  ) {
    return this.accountIntelligenceService.updateCompetitor(projectId, accountId, competitorId, dto);
  }

  @Post('competitors/:competitorId/confirm')
  confirmCompetitor(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Param('competitorId') competitorId: string
  ) {
    return this.accountIntelligenceService.confirmCompetitor(projectId, accountId, competitorId);
  }

  @Post('competitors/:competitorId/reject')
  rejectCompetitor(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Param('competitorId') competitorId: string
  ) {
    return this.accountIntelligenceService.rejectCompetitor(projectId, accountId, competitorId);
  }

  @Get('runs')
  listRuns(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.accountIntelligenceService.listRuns(projectId, accountId);
  }

  @Post('analyze')
  analyze(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: AnalyzeAccountDto
  ) {
    return this.accountIntelligenceService.analyze(projectId, accountId, dto);
  }

  @Get('operation-plans')
  listPlans(@Param('projectId') projectId: string, @Param('accountId') accountId: string) {
    return this.accountIntelligenceService.listOperationPlans(projectId, accountId);
  }

  @Post('operation-plan')
  generatePlan(
    @Param('projectId') projectId: string,
    @Param('accountId') accountId: string,
    @Body() dto: GenerateOperationPlanDto
  ) {
    return this.accountIntelligenceService.generateOperationPlan(projectId, accountId, dto);
  }
}

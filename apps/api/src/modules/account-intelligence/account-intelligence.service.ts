import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { DataConnectorService } from '../data-connectors/data-connector.service';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyzeAccountDto } from './dto/analyze-account.dto';
import { CreateCompetitorAccountDto } from './dto/create-competitor-account.dto';
import { GenerateOperationPlanDto } from './dto/generate-operation-plan.dto';
import { ResolveAccountUrlDto } from './dto/resolve-account-url.dto';
import { UpsertAccountSnapshotDto } from './dto/upsert-account-snapshot.dto';
import { UpdateCompetitorAccountDto } from './dto/update-competitor-account.dto';
import { AccountAnalysisProfile, ProfileConfidence, ProfileLifecycleStatus } from './account-analysis-profile.types';
import { normalizeProfileUrl, resolveAccountUrl } from './account-connectors';

type ProjectRow = Prisma.ProjectGetPayload<{
  select: {
    id: true;
    name: true;
    industry: true;
    description: true;
    targetCustomer: true;
    mainProducts: true;
    brandKeywords: true;
    status: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

type AccountRow = Prisma.SocialAccountGetPayload<{
  select: {
    id: true;
    projectId: true;
    platform: true;
    accountName: true;
    handle: true;
    externalUserId: true;
    homepageUrl: true;
    avatarUrl: true;
    bio: true;
    verified: true;
    positioning: true;
    targetAudience: true;
    contentStyle: true;
    conversionGoal: true;
    followerCount: true;
    followingCount: true;
    contentCount: true;
    lastSyncedAt: true;
    dataSource: true;
    authStatus: true;
    extra: true;
    status: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

type PublicProfileRow = {
  sourceUrl?: string | null;
  sourceType?: string | null;
  sourceMethod?: string | null;
  confidence?: string | null;
  accountName?: string | null;
  homepageUrl?: string | null;
  bio?: string | null;
  followerCountLabel?: string | null;
  followingCountLabel?: string | null;
  contentCountLabel?: string | null;
  contentCountStatus?: string | null;
  note?: string | null;
  capturedAt?: string | null;
};

type SnapshotRow = Prisma.SocialAccountSnapshotGetPayload<{
  select: {
    id: true;
    projectId: true;
    accountId: true;
    platform: true;
    accountName: true;
    handle: true;
    profileUrl: true;
    avatarUrl: true;
    bio: true;
    followerCount: true;
    followingCount: true;
    contentCount: true;
    verified: true;
    avgEngagement: true;
    rawData: true;
    contentSamples: true;
    source: true;
    status: true;
    errorMessage: true;
    capturedAt: true;
    createdAt: true;
  };
}>;

type CompetitorRow = Prisma.CompetitorAccountGetPayload<{
  select: {
    id: true;
    projectId: true;
    sourceAccountId: true;
    platform: true;
    accountName: true;
    profileUrl: true;
    handle: true;
    reason: true;
    relationType: true;
    confirmStatus: true;
    extra: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

type AnalysisRunRow = Prisma.AccountAnalysisRunGetPayload<{
  select: {
    id: true;
    projectId: true;
    accountId: true;
    snapshotId: true;
    runType: true;
    status: true;
    input: true;
    result: true;
    summary: true;
    errorMessage: true;
    createdBy: true;
    createdAt: true;
    completedAt: true;
  };
}>;

type AnalysisProfileRow = Prisma.AccountAnalysisProfileGetPayload<{
  select: {
    id: true;
    projectId: true;
    accountId: true;
    analysisRunId: true;
    snapshotId: true;
    profileKind: true;
    status: true;
    confidence: true;
    summary: true;
    profileJson: true;
    sourceSummary: true;
    missingData: true;
    evidenceIds: true;
    createdBy: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

type PlanItemRow = Prisma.OperationPlanItemGetPayload<{
  select: {
    id: true;
    planId: true;
    itemType: true;
    title: true;
    description: true;
    priority: true;
    dueDate: true;
    status: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

type PlanRow = Prisma.OperationPlanGetPayload<{
  include: {
    items: true;
  };
}>;

type OperationItemInput = {
  itemType: string;
  title: string;
  description?: string | null;
  priority?: string | null;
  dueDate?: string | null;
  status?: string | null;
};

type IntelligenceResult = {
  summary: string;
  profileDiagnosis: {
    positioning: string;
    audience: string;
    conversion: string;
  };
  contentDiagnosis: {
    contentPillars: string[];
    strengths: string[];
    weaknesses: string[];
  };
  competitorBenchmark: {
    findings: string[];
    patterns: string[];
  };
  gapAnalysis: {
    criticalGaps: string[];
    quickWins: string[];
  };
  operationPlan: {
    strategy: string;
    cadence: string;
    contentDirections: string[];
    actions: OperationItemInput[];
    metrics: string[];
  };
  evidence: {
    currentAccount: Record<string, unknown>;
    snapshot: Record<string, unknown> | null;
    competitors: Record<string, unknown>[];
  };
};

type PlanResult = {
  title: string;
  objective: string;
  strategySummary: string;
  periodStart: string;
  periodEnd: string;
  items: OperationItemInput[];
};

@Injectable()
export class AccountIntelligenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiGatewayService: AiGatewayService,
    private readonly dataConnectorService: DataConnectorService
  ) {}

  async getDashboard(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    const project = await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const [snapshots, competitors, runs, plans, profiles] = await Promise.all([
      this.prisma.socialAccountSnapshot.findMany({
        where: { projectId: parsedProjectId, accountId: parsedAccountId },
        orderBy: { capturedAt: 'desc' },
        take: 20
      }),
      this.prisma.competitorAccount.findMany({
        where: { projectId: parsedProjectId, sourceAccountId: parsedAccountId },
        orderBy: [{ confirmStatus: 'asc' }, { createdAt: 'desc' }]
      }),
      this.prisma.accountAnalysisRun.findMany({
        where: { projectId: parsedProjectId, accountId: parsedAccountId },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),
      this.prisma.operationPlan.findMany({
        where: { projectId: parsedProjectId, accountId: parsedAccountId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          items: {
            orderBy: { createdAt: 'asc' }
          }
        }
      }),
      this.prisma.accountAnalysisProfile.findMany({
        where: { projectId: parsedProjectId, accountId: parsedAccountId },
        orderBy: { createdAt: 'desc' },
        take: 10
      })
    ]);

    return {
      project: this.mapProject(project),
      account: this.mapAccount(account),
      snapshots: snapshots.map((item) => this.mapSnapshot(item)),
      competitors: competitors.map((item) => this.mapCompetitor(item)),
      analysisRuns: runs.map((item) => this.mapAnalysisRun(item)),
      analysisProfiles: profiles.map((item) => this.mapAnalysisProfile(item)),
      operationPlans: plans.map((item) => this.mapPlan(item)),
      latestAnalysisRun: runs[0] ? this.mapAnalysisRun(runs[0]) : null,
      latestAnalysisProfile: profiles[0] ? this.mapAnalysisProfile(profiles[0]) : null,
      latestOperationPlan: plans[0] ? this.mapPlan(plans[0]) : null,
      capabilities: this.getCapabilities(account.platform)
    };
  }

  async resolveAccountUrl(projectId: string, dto: ResolveAccountUrlDto) {
    return this.dataConnectorService.resolveAccountUrl(projectId, dto);
  }

  async syncAccount(projectId: string, accountId: string, dto: UpsertAccountSnapshotDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);
    const merged = this.mergeSnapshotInput(account, dto);

    const [updatedAccount, snapshot] = await this.prisma.$transaction(async (tx) => {
      const nextAccount = await tx.socialAccount.update({
        where: { id: parsedAccountId },
        data: {
          ...(dto.accountName !== undefined ? { accountName: dto.accountName || account.accountName } : {}),
          ...(dto.handle !== undefined ? { handle: dto.handle || null } : {}),
          ...(dto.profileUrl !== undefined ? { homepageUrl: dto.profileUrl || null } : {}),
          ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl || null } : {}),
          ...(dto.bio !== undefined ? { bio: dto.bio || null } : {}),
          ...(dto.positioning !== undefined ? { positioning: dto.positioning || null } : {}),
          ...(dto.targetAudience !== undefined ? { targetAudience: dto.targetAudience || null } : {}),
          ...(dto.contentStyle !== undefined ? { contentStyle: dto.contentStyle || null } : {}),
          ...(dto.conversionGoal !== undefined ? { conversionGoal: dto.conversionGoal || null } : {}),
          ...(dto.followerCount !== undefined ? { followerCount: dto.followerCount ?? 0 } : {}),
          ...(dto.followingCount !== undefined ? { followingCount: dto.followingCount ?? 0 } : {}),
          ...(dto.contentCount !== undefined ? { contentCount: dto.contentCount ?? 0 } : {}),
          ...(dto.verified !== undefined ? { verified: dto.verified } : {}),
          ...(dto.dataSource !== undefined ? { dataSource: dto.dataSource || null } : {}),
          lastSyncedAt: new Date()
        }
      });

      const createdSnapshot = await tx.socialAccountSnapshot.create({
        data: {
          projectId: parsedProjectId,
          accountId: parsedAccountId,
          platform: nextAccount.platform,
          accountName: merged.accountName,
          handle: merged.handle,
          profileUrl: merged.profileUrl,
          avatarUrl: merged.avatarUrl,
          bio: merged.bio,
          followerCount: merged.followerCount,
          followingCount: merged.followingCount,
          contentCount: merged.contentCount,
          verified: merged.verified,
          avgEngagement: merged.avgEngagement === undefined ? undefined : new Prisma.Decimal(merged.avgEngagement),
          rawData: merged.rawData === undefined ? undefined : (merged.rawData as Prisma.InputJsonValue),
          contentSamples: merged.contentSamples === undefined ? undefined : (merged.contentSamples as Prisma.InputJsonValue),
          source: merged.source,
          status: merged.status,
          errorMessage: merged.errorMessage || null,
          capturedAt: new Date()
        }
      });

      return [nextAccount, createdSnapshot] as const;
    });

    return {
      account: this.mapAccount(updatedAccount),
      snapshot: this.mapSnapshot(snapshot)
    };
  }

  async createSnapshot(projectId: string, accountId: string, dto: UpsertAccountSnapshotDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);
    const merged = this.mergeSnapshotInput(account, dto);

    const snapshot = await this.prisma.socialAccountSnapshot.create({
      data: {
        projectId: parsedProjectId,
        accountId: parsedAccountId,
        platform: account.platform,
        accountName: merged.accountName,
        handle: merged.handle,
        profileUrl: merged.profileUrl,
        avatarUrl: merged.avatarUrl,
        bio: merged.bio,
        followerCount: merged.followerCount,
        followingCount: merged.followingCount,
        contentCount: merged.contentCount,
        verified: merged.verified,
        avgEngagement: merged.avgEngagement === undefined ? undefined : new Prisma.Decimal(merged.avgEngagement),
        rawData: merged.rawData === undefined ? undefined : (merged.rawData as Prisma.InputJsonValue),
        contentSamples: merged.contentSamples === undefined ? undefined : (merged.contentSamples as Prisma.InputJsonValue),
        source: merged.source,
        status: merged.status,
        errorMessage: merged.errorMessage || null,
        capturedAt: new Date()
      }
    });

    return this.mapSnapshot(snapshot);
  }

  async listSnapshots(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const snapshots = await this.prisma.socialAccountSnapshot.findMany({
      where: { projectId: parsedProjectId, accountId: parsedAccountId },
      orderBy: { capturedAt: 'desc' }
    });

    return snapshots.map((item) => this.mapSnapshot(item));
  }

  async listCompetitors(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const competitors = await this.prisma.competitorAccount.findMany({
      where: { projectId: parsedProjectId, sourceAccountId: parsedAccountId },
      orderBy: [{ confirmStatus: 'asc' }, { createdAt: 'desc' }]
    });

    return competitors.map((item) => this.mapCompetitor(item));
  }

  async createCompetitor(projectId: string, accountId: string, dto: CreateCompetitorAccountDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    const sourceAccount = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const resolved = dto.url ? resolveAccountUrl(dto.url) : null;
    const competitor = await this.prisma.competitorAccount.create({
      data: {
        projectId: parsedProjectId,
        sourceAccountId: parsedAccountId,
        platform: (dto.platform || resolved?.platform || sourceAccount.platform || 'unknown').toString(),
        accountName: dto.accountName || resolved?.accountName || '未命名对标账号',
        profileUrl: normalizeProfileUrl(dto.profileUrl || resolved?.profileUrl || dto.url || ''),
        handle: dto.handle || resolved?.handle || null,
        reason: dto.reason || null,
        relationType: dto.relationType || 'benchmark',
        confirmStatus: dto.confirmStatus || 'pending',
        extra: dto.extra === undefined ? undefined : (dto.extra as Prisma.InputJsonValue)
      }
    });

    return this.mapCompetitor(competitor);
  }

  async updateCompetitor(projectId: string, accountId: string, competitorId: string, dto: UpdateCompetitorAccountDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    const parsedCompetitorId = this.parseId(competitorId, 'competitor');
    await this.ensureProjectExists(parsedProjectId);
    await this.getAccountOrThrow(parsedProjectId, parsedAccountId);
    await this.getCompetitorOrThrow(parsedProjectId, parsedAccountId, parsedCompetitorId);

    const competitor = await this.prisma.competitorAccount.update({
      where: { id: parsedCompetitorId },
      data: {
        ...(dto.reason !== undefined ? { reason: dto.reason || null } : {}),
        ...(dto.relationType !== undefined ? { relationType: dto.relationType || 'benchmark' } : {}),
        ...(dto.confirmStatus !== undefined ? { confirmStatus: dto.confirmStatus } : {}),
        ...(dto.accountName !== undefined ? { accountName: dto.accountName || '未命名对标账号' } : {}),
        ...(dto.profileUrl !== undefined ? { profileUrl: dto.profileUrl || null } : {}),
        ...(dto.handle !== undefined ? { handle: dto.handle || null } : {}),
        ...(dto.extra !== undefined ? { extra: dto.extra as Prisma.InputJsonValue } : {})
      }
    });

    return this.mapCompetitor(competitor);
  }

  async confirmCompetitor(projectId: string, accountId: string, competitorId: string) {
    return this.updateCompetitor(projectId, accountId, competitorId, { confirmStatus: 'confirmed' });
  }

  async rejectCompetitor(projectId: string, accountId: string, competitorId: string) {
    return this.updateCompetitor(projectId, accountId, competitorId, { confirmStatus: 'rejected' });
  }

  async listRuns(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const runs = await this.prisma.accountAnalysisRun.findMany({
      where: { projectId: parsedProjectId, accountId: parsedAccountId },
      orderBy: { createdAt: 'desc' }
    });

    return runs.map((item) => this.mapAnalysisRun(item));
  }

  async analyze(projectId: string, accountId: string, dto: AnalyzeAccountDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    const project = await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);
    const publicProfile = this.getPublicProfile(account);
    const snapshot = dto.snapshotId
      ? await this.getSnapshotOrThrow(parsedProjectId, parsedAccountId, dto.snapshotId)
      : await this.getLatestSnapshot(parsedProjectId, parsedAccountId);
    const competitors = await this.getCompetitorSelection(parsedProjectId, parsedAccountId, dto.competitorIds);

    const aiResponse = await this.aiGatewayService.generate({
      requestId: randomUUID(),
      projectId: parsedProjectId.toString(),
      accountId: parsedAccountId.toString(),
      taskType: 'content_plan',
      promptTemplateCode: 'account_intelligence_analysis_v1',
      input: {
        userPrompt: this.buildAnalysisPrompt(project, account, publicProfile, snapshot, competitors, dto.extraInstructions),
        context: {
          project: this.mapProject(project),
          account: this.mapAccount(account),
          publicProfile,
          snapshot: snapshot ? this.mapSnapshot(snapshot) : null,
          competitors: competitors.map((item) => this.mapCompetitor(item)),
          extraInstructions: dto.extraInstructions ?? null
        }
      },
      options: {
        requireJson: true,
        temperature: 0.4
      }
    });

    const result =
      this.parseIntelligenceResult(aiResponse.output.json) ??
      this.buildFallbackAnalysis(project, account, publicProfile, snapshot, competitors, dto.extraInstructions);
    const status = aiResponse.status === 'success' ? 'success' : 'failed';
    const summary = result.summary;

    const analysisOutput = await this.prisma.$transaction(async (tx) => {
      const analysisRun = await tx.accountAnalysisRun.create({
        data: {
          projectId: parsedProjectId,
          accountId: parsedAccountId,
          snapshotId: snapshot?.id,
          runType: 'account_intelligence_analysis',
          status,
          input: {
            snapshotId: snapshot?.id?.toString() ?? null,
            competitorIds: competitors.map((item) => item.id.toString()),
            extraInstructions: dto.extraInstructions ?? null
          } as Prisma.InputJsonValue,
          result: result as Prisma.InputJsonValue,
          summary,
          errorMessage: aiResponse.error?.message ?? null,
          completedAt: new Date()
        }
      });

      const analysisProfile = await tx.accountAnalysisProfile.create({
        data: {
          projectId: parsedProjectId,
          accountId: parsedAccountId,
          analysisRunId: analysisRun.id,
          snapshotId: snapshot?.id ?? null,
          profileKind: 'commercial_analysis',
          status: this.inferProfileLifecycleStatus(status, aiResponse.status),
          confidence: this.inferProfileConfidence(aiResponse.status, result),
          summary,
          profileJson: this.buildAnalysisProfile({
            project,
            account,
            publicProfile,
            snapshot,
            competitors,
            result,
            analysisRunId: analysisRun.id,
            status,
            aiStatus: aiResponse.status,
            extraInstructions: dto.extraInstructions ?? null
          }) as Prisma.InputJsonValue,
          sourceSummary: {
            sourceType: publicProfile ? 'public_profile_analysis' : snapshot ? 'snapshot_analysis' : 'account_analysis',
            sourceMethod: aiResponse.status === 'success' ? 'ai_reasoning' : 'fallback_reasoning',
            confidence: this.inferProfileConfidence(aiResponse.status, result),
            evidenceIds: this.collectProfileEvidenceIds(publicProfile, snapshot, competitors),
            analyzedAt: new Date().toISOString(),
            notes: aiResponse.error?.message ?? null
          } as Prisma.InputJsonValue,
          missingData: this.collectMissingProfileData(account, publicProfile, snapshot, competitors) as Prisma.InputJsonValue,
          evidenceIds: this.collectProfileEvidenceIds(publicProfile, snapshot, competitors) as Prisma.InputJsonValue
        }
      });

      return { analysisRun, analysisProfile };
    });

    return {
      analysisRun: this.mapAnalysisRun(analysisOutput.analysisRun),
      analysisProfile: this.mapAnalysisProfile(analysisOutput.analysisProfile)
    };
  }

  async listOperationPlans(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    await this.ensureProjectExists(parsedProjectId);
    await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const plans = await this.prisma.operationPlan.findMany({
      where: { projectId: parsedProjectId, accountId: parsedAccountId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    return plans.map((item) => this.mapPlan(item));
  }

  async generateOperationPlan(projectId: string, accountId: string, dto: GenerateOperationPlanDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    const project = await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);
    const latestAnalysis = await this.getLatestAnalysisRun(parsedProjectId, parsedAccountId);
    const plan = this.buildFallbackPlan(project, account, latestAnalysis, dto);

    const aiResponse = await this.aiGatewayService.generate({
      requestId: randomUUID(),
      projectId: parsedProjectId.toString(),
      accountId: parsedAccountId.toString(),
      taskType: 'content_plan',
      promptTemplateCode: 'account_intelligence_plan_v1',
      input: {
        userPrompt: this.buildPlanPrompt(project, account, latestAnalysis, dto, plan),
        context: {
          project: this.mapProject(project),
          account: this.mapAccount(account),
          latestAnalysis: latestAnalysis ? this.mapAnalysisRun(latestAnalysis) : null,
          objective: dto.objective ?? null,
          periodDays: dto.periodDays ?? 30,
          extraInstructions: dto.extraInstructions ?? null
        }
      },
      options: {
        requireJson: true,
        temperature: 0.3
      }
    });

    const parsedPlan = this.parsePlanResult(aiResponse.output.json) ?? plan;
    const createdPlan = await this.prisma.$transaction(async (tx) => {
      const nextPlan = await tx.operationPlan.create({
        data: {
          projectId: parsedProjectId,
          accountId: parsedAccountId,
          analysisRunId: latestAnalysis?.id,
          title: parsedPlan.title,
          objective: parsedPlan.objective,
          strategySummary: parsedPlan.strategySummary,
          periodStart: new Date(parsedPlan.periodStart),
          periodEnd: new Date(parsedPlan.periodEnd),
          status: 'draft',
          rawPlan: {
            source: aiResponse.status,
            result: aiResponse.output.json ?? null,
            fallback: aiResponse.status !== 'success'
          } as Prisma.InputJsonValue
        }
      });

      const items: PlanItemRow[] = await Promise.all(
        parsedPlan.items.map((item) =>
          tx.operationPlanItem.create({
            data: {
              planId: nextPlan.id,
              itemType: item.itemType,
              title: item.title,
              description: item.description ?? null,
              priority: item.priority ?? 'medium',
              dueDate: item.dueDate ? new Date(item.dueDate) : null,
              status: item.status ?? 'todo'
            }
          })
        )
      );

      return { plan: nextPlan, items };
    });

    const finalPlan = await this.prisma.operationPlan.findUnique({
      where: { id: createdPlan.plan.id },
      include: {
        items: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!finalPlan) {
      throw new NotFoundException(`Operation plan not found: ${createdPlan.plan.id.toString()}`);
    }

    return this.mapPlan(finalPlan);
  }

  private async getCompetitorSelection(projectId: bigint, accountId: bigint, competitorIds?: string[]) {
    if (competitorIds?.length) {
      const parsedIds = competitorIds.map((id) => this.parseId(id, 'competitor'));
      const competitors = await this.prisma.competitorAccount.findMany({
        where: {
          id: { in: parsedIds },
          projectId,
          sourceAccountId: accountId
        }
      });
      return competitors;
    }

    return this.prisma.competitorAccount.findMany({
      where: {
        projectId,
        sourceAccountId: accountId
      },
      orderBy: [{ confirmStatus: 'asc' }, { createdAt: 'desc' }],
      take: 5
    });
  }

  private async getLatestSnapshot(projectId: bigint, accountId: bigint) {
    return this.prisma.socialAccountSnapshot.findFirst({
      where: { projectId, accountId },
      orderBy: { capturedAt: 'desc' }
    });
  }

  private async getLatestAnalysisRun(projectId: bigint, accountId: bigint) {
    return this.prisma.accountAnalysisRun.findFirst({
      where: { projectId, accountId },
      orderBy: { createdAt: 'desc' }
    });
  }

  private async getSnapshotOrThrow(projectId: bigint, accountId: bigint, snapshotId: string) {
    const parsedSnapshotId = this.parseId(snapshotId, 'snapshot');
    const snapshot = await this.prisma.socialAccountSnapshot.findFirst({
      where: {
        id: parsedSnapshotId,
        projectId,
        accountId
      }
    });

    if (!snapshot) {
      throw new NotFoundException(`Snapshot not found: ${snapshotId}`);
    }

    return snapshot;
  }

  private async getCompetitorOrThrow(projectId: bigint, accountId: bigint, competitorId: bigint) {
    const competitor = await this.prisma.competitorAccount.findFirst({
      where: {
        id: competitorId,
        projectId,
        sourceAccountId: accountId
      }
    });

    if (!competitor) {
      throw new NotFoundException(`Competitor not found: ${competitorId.toString()}`);
    }

    return competitor;
  }

  private async getAccountOrThrow(projectId: bigint, accountId: bigint) {
    const account = await this.prisma.socialAccount.findFirst({
      where: {
        id: accountId,
        projectId
      }
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId.toString()}`);
    }

    return account;
  }

  private async findExistingAccount(projectId: bigint, platform: string, homepageUrl: string, handle: string | null) {
    return this.prisma.socialAccount.findFirst({
      where: {
        projectId,
        OR: [
          { homepageUrl },
          ...(handle ? [{ platform, handle }] : [])
        ]
      },
    });
  }

  private async ensureProjectExists(id: bigint) {
    const project = await this.prisma.project.findUnique({
      where: { id }
    });

    if (!project) {
      throw new NotFoundException(`Project not found: ${id.toString()}`);
    }

    return project;
  }

  private parseId(value: string, label: string) {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(`Invalid ${label} id: ${value}`);
    }
  }

  private mapProject(project: ProjectRow) {
    return {
      id: project.id.toString(),
      name: project.name,
      industry: project.industry,
      description: project.description,
      targetCustomer: project.targetCustomer,
      mainProducts: project.mainProducts,
      brandKeywords: project.brandKeywords,
      status: project.status,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString()
    };
  }

  private mapAccount(account: AccountRow) {
    return {
      id: account.id.toString(),
      projectId: account.projectId.toString(),
      platform: account.platform,
      accountName: account.accountName,
      handle: account.handle,
      externalUserId: account.externalUserId,
      homepageUrl: account.homepageUrl,
      avatarUrl: account.avatarUrl,
      bio: account.bio,
      verified: account.verified,
      positioning: account.positioning,
      targetAudience: account.targetAudience,
      contentStyle: account.contentStyle,
      conversionGoal: account.conversionGoal,
      followerCount: account.followerCount,
      followingCount: account.followingCount,
      contentCount: account.contentCount,
      lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
      dataSource: account.dataSource,
      authStatus: account.authStatus,
      extra: account.extra,
      status: account.status,
      createdAt: account.createdAt.toISOString(),
      updatedAt: account.updatedAt.toISOString()
    };
  }

  private getPublicProfile(account: AccountRow) {
    const extra = this.toPlainObject(account.extra);
    const publicProfile = extra?.publicProfile;
    if (!publicProfile || typeof publicProfile !== 'object' || Array.isArray(publicProfile)) {
      return null;
    }

    return publicProfile as PublicProfileRow;
  }

  private toPlainObject(value: Prisma.JsonValue | null | undefined) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    return value as Record<string, unknown>;
  }

  private mapSnapshot(snapshot: SnapshotRow) {
    return {
      id: snapshot.id.toString(),
      projectId: snapshot.projectId.toString(),
      accountId: snapshot.accountId.toString(),
      platform: snapshot.platform,
      accountName: snapshot.accountName,
      handle: snapshot.handle,
      profileUrl: snapshot.profileUrl,
      avatarUrl: snapshot.avatarUrl,
      bio: snapshot.bio,
      followerCount: snapshot.followerCount,
      followingCount: snapshot.followingCount,
      contentCount: snapshot.contentCount,
      verified: snapshot.verified,
      avgEngagement: snapshot.avgEngagement?.toString() ?? null,
      rawData: snapshot.rawData,
      contentSamples: snapshot.contentSamples,
      source: snapshot.source,
      status: snapshot.status,
      errorMessage: snapshot.errorMessage,
      capturedAt: snapshot.capturedAt.toISOString(),
      createdAt: snapshot.createdAt.toISOString()
    };
  }

  private mapCompetitor(competitor: CompetitorRow) {
    return {
      id: competitor.id.toString(),
      projectId: competitor.projectId.toString(),
      sourceAccountId: competitor.sourceAccountId?.toString() ?? null,
      platform: competitor.platform,
      accountName: competitor.accountName,
      profileUrl: competitor.profileUrl,
      handle: competitor.handle,
      reason: competitor.reason,
      relationType: competitor.relationType,
      confirmStatus: competitor.confirmStatus,
      extra: competitor.extra,
      createdAt: competitor.createdAt.toISOString(),
      updatedAt: competitor.updatedAt.toISOString()
    };
  }

  private mapAnalysisRun(run: AnalysisRunRow) {
    return {
      id: run.id.toString(),
      projectId: run.projectId.toString(),
      accountId: run.accountId.toString(),
      snapshotId: run.snapshotId?.toString() ?? null,
      runType: run.runType,
      status: run.status,
      input: run.input,
      result: run.result,
      summary: run.summary,
      errorMessage: run.errorMessage,
      createdBy: run.createdBy?.toString() ?? null,
      createdAt: run.createdAt.toISOString(),
      completedAt: run.completedAt?.toISOString() ?? null
    };
  }

  private mapAnalysisProfile(profile: AnalysisProfileRow) {
    return {
      id: profile.id.toString(),
      projectId: profile.projectId.toString(),
      accountId: profile.accountId.toString(),
      analysisRunId: profile.analysisRunId?.toString() ?? null,
      snapshotId: profile.snapshotId?.toString() ?? null,
      profileKind: profile.profileKind,
      status: profile.status,
      confidence: profile.confidence,
      summary: profile.summary,
      profileJson: profile.profileJson,
      sourceSummary: profile.sourceSummary,
      missingData: profile.missingData,
      evidenceIds: profile.evidenceIds,
      createdBy: profile.createdBy?.toString() ?? null,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString()
    };
  }

  private mapPlan(plan: PlanRow) {
    return {
      id: plan.id.toString(),
      projectId: plan.projectId.toString(),
      accountId: plan.accountId.toString(),
      analysisRunId: plan.analysisRunId?.toString() ?? null,
      title: plan.title,
      objective: plan.objective,
      strategySummary: plan.strategySummary,
      periodStart: plan.periodStart?.toISOString() ?? null,
      periodEnd: plan.periodEnd?.toISOString() ?? null,
      status: plan.status,
      rawPlan: plan.rawPlan,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
      items: plan.items.map((item) => this.mapPlanItem(item))
    };
  }

  private mapPlanItem(item: PlanItemRow) {
    return {
      id: item.id.toString(),
      planId: item.planId.toString(),
      itemType: item.itemType,
      title: item.title,
      description: item.description,
      priority: item.priority,
      dueDate: item.dueDate?.toISOString() ?? null,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString()
    };
  }

  private getCapabilities(platform: string) {
    const key = this.normalizePlatform(platform);
    return {
      platform: key,
      ...this.platformCapabilityByName(key)
    };
  }

  private platformCapabilityByName(platform: string) {
    const capabilities = {
      douyin: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: true,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      xiaohongshu: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: false,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      zhihu: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: false,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      tiktok: {
        resolveUrl: true,
        fetchProfile: true,
        fetchRecentContents: true,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: true,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      instagram: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: true,
        searchCompetitors: false,
        requiresOAuth: true,
        requiresBusinessAccount: true,
        supportsManualFallback: true
      },
      facebook: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: true,
        searchCompetitors: false,
        requiresOAuth: true,
        requiresBusinessAccount: true,
        supportsManualFallback: true
      },
      weibo: {
        resolveUrl: true,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: false,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      x: {
        resolveUrl: true,
        fetchProfile: true,
        fetchRecentContents: true,
        fetchInsights: false,
        searchCompetitors: true,
        requiresOAuth: true,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      },
      unknown: {
        resolveUrl: false,
        fetchProfile: false,
        fetchRecentContents: false,
        fetchInsights: false,
        searchCompetitors: false,
        requiresOAuth: false,
        requiresBusinessAccount: false,
        supportsManualFallback: true
      }
    } as const;

    return capabilities[platform as keyof typeof capabilities] ?? capabilities.unknown;
  }

  private normalizePlatform(platform: string) {
    return platform.toLowerCase();
  }

  private mergeSnapshotInput(account: AccountRow, dto: UpsertAccountSnapshotDto) {
    return {
      accountName: dto.accountName ?? account.accountName,
      handle: dto.handle ?? account.handle,
      profileUrl: dto.profileUrl ?? account.homepageUrl,
      avatarUrl: dto.avatarUrl ?? account.avatarUrl,
      bio: dto.bio ?? account.bio,
      followerCount: dto.followerCount ?? account.followerCount,
      followingCount: dto.followingCount ?? account.followingCount,
      contentCount: dto.contentCount ?? account.contentCount,
      verified: dto.verified ?? account.verified,
      avgEngagement: dto.avgEngagement,
      rawData: dto.rawData,
      contentSamples: dto.contentSamples,
      source: dto.source ?? 'manual',
      status: dto.status ?? 'success',
      errorMessage: dto.errorMessage ?? null
    };
  }

  private buildAnalysisPrompt(
    project: ProjectRow,
    account: AccountRow,
    publicProfile: PublicProfileRow | null,
    snapshot: SnapshotRow | null,
    competitors: CompetitorRow[],
    extraInstructions?: string
  ) {
    return [
      '请根据以下账号上下文，输出一个结构化的账号诊断结果。',
      `项目：${project.name}`,
      `行业：${project.industry ?? '未填写'}`,
      `项目简介：${project.description ?? '未填写'}`,
      `目标客户：${project.targetCustomer ?? '未填写'}`,
      `主推产品：${project.mainProducts ?? '未填写'}`,
      `品牌关键词：${project.brandKeywords ?? '未填写'}`,
      `当前账号：${account.accountName}`,
      `平台：${account.platform}`,
      `主页：${account.homepageUrl ?? '未填写'}`,
      `账号定位：${account.positioning ?? '未填写'}`,
      `目标受众：${account.targetAudience ?? '未填写'}`,
      `内容风格：${account.contentStyle ?? '未填写'}`,
      `转化目标：${account.conversionGoal ?? '未填写'}`,
      `粉丝数：${account.followerCount}`,
      `内容数：${account.contentCount}`,
      `publicProfile (highest priority): ${publicProfile ? JSON.stringify(publicProfile, null, 2) : 'none'}`,
      'Use publicProfile as the primary source and treat snapshots as secondary evidence.',
      `最近快照：${snapshot ? JSON.stringify(this.mapSnapshot(snapshot), null, 2) : '无'}`,
      `对标账号：${JSON.stringify(competitors.map((item) => this.mapCompetitor(item)), null, 2)}`,
      extraInstructions ? `额外要求：${extraInstructions}` : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  private buildFallbackAnalysis(
    project: ProjectRow,
    account: AccountRow,
    publicProfile: PublicProfileRow | null,
    snapshot: SnapshotRow | null,
    competitors: CompetitorRow[],
    extraInstructions?: string
  ): IntelligenceResult {
    const missingProfile: string[] = [];
    const profileName = publicProfile?.accountName ?? account.accountName;
    const profileBio = publicProfile?.bio ?? account.bio;
    const resolvedPositioning = account.positioning ?? profileBio ?? project.brandKeywords ?? project.industry ?? null;
    const resolvedAudience = account.targetAudience ?? project.targetCustomer ?? profileBio ?? null;
    const resolvedConversionGoal = account.conversionGoal ?? publicProfile?.note ?? null;
    if (!account.bio) missingProfile.push('简介不完整');
    if (!account.avatarUrl) missingProfile.push('头像缺失');
    if (!account.positioning) missingProfile.push('定位不明确');
    if (!account.conversionGoal) missingProfile.push('转化目标未定义');

    const contentPillars = this.deriveContentPillars({ ...account, contentStyle: account.contentStyle ?? publicProfile?.bio ?? account.positioning ?? account.bio } as AccountRow, project);
    const currentSize = account.followerCount || 0;
    const strengthHint = currentSize > 10000 ? '已有一定粉丝基础，可围绕转化和复用内容体系扩展' : '账号规模较小，适合先打清晰定位和内容栏目';

    return {
      summary: `${profileName} has usable profile basics, but ${missingProfile.length} key signals still need validation.`, 
      profileDiagnosis: {
        positioning: resolvedPositioning || `Rebuild positioning around ${project.industry ?? 'the project industry'}.`,
        audience: resolvedAudience || 'Clarify the target audience.',
        conversion: resolvedConversionGoal || 'Clarify the primary conversion path (DM, form, or store visit).',
      },
      contentDiagnosis: {
        contentPillars,
        strengths: [strengthHint, publicProfile?.bio ? 'Public profile bio is available for refinement.' : `Platform ${account.platform} matches this content style.`],
        weaknesses: missingProfile.length ? missingProfile : ['Need more content samples and public profile signals.']
      },
      competitorBenchmark: {
        findings: competitors.length
          ? competitors.map((item) => `${item.accountName} (${item.platform}) 已纳入对标参考。`)
          : ['尚未设置对标账号，建议先手动补入 3 个同行账号。'],
        patterns: competitors.length
          ? ['先对标账号内容结构，再对标标题、封面和转化路径。']
          : ['先补对标样本，再进行趋势判断。']
      },
      gapAnalysis: {
        criticalGaps: [
          ...missingProfile,
          competitors.length ? '' : '对标账号样本不足'
        ].filter(Boolean),
        quickWins: [
          '完善账号简介与定位',
          '补齐首页固定栏目',
          '先做 3 条样板内容'
        ]
      },
      operationPlan: {
        strategy: resolvedPositioning || `Build positioning around ${project.industry ?? 'the project industry'}.`,
        cadence: '建议每周 3-5 条内容，先稳定更新再优化节奏',
        contentDirections: contentPillars,
        actions: [
          {
            itemType: 'profile_optimization',
            title: '完善账号资料页',
            description: '补全头像、简介、定位、转化入口和固定栏目。',
            priority: 'high',
            dueDate: this.addDaysToDate(new Date(), 3).toISOString(),
            status: 'todo'
          },
          {
            itemType: 'content_setup',
            title: '建立 3 个内容栏目',
            description: '围绕种草、专业知识和转化导向构建稳定栏目。',
            priority: 'high',
            dueDate: this.addDaysToDate(new Date(), 7).toISOString(),
            status: 'todo'
          },
          {
            itemType: 'benchmark_collection',
            title: '补充 3 个对标账号',
            description: '优先选择同品类、同平台、同阶段账号。',
            priority: 'medium',
            dueDate: this.addDaysToDate(new Date(), 5).toISOString(),
            status: 'todo'
          }
        ],
        metrics: ['主页访问量', '私信量', '收藏量', '转化点击量']
      },
      evidence: {
        currentAccount: this.mapAccount(account),
        snapshot: snapshot ? this.mapSnapshot(snapshot) : null,
        competitors: competitors.map((item) => this.mapCompetitor(item))
      }
    };
  }

  private buildPlanPrompt(
    project: ProjectRow,
    account: AccountRow,
    analysisRun: AnalysisRunRow | null,
    dto: GenerateOperationPlanDto,
    fallback: PlanResult
  ) {
    return [
      '请基于以下账号诊断结果，输出一个可执行的 30 天运营方案。',
      `项目：${project.name}`,
      `账号：${account.accountName}`,
      `账号定位：${account.positioning ?? '未填写'}`,
      `转化目标：${account.conversionGoal ?? '未填写'}`,
      `最近分析：${analysisRun ? JSON.stringify(this.mapAnalysisRun(analysisRun), null, 2) : '无'}`,
      `建议方案：${JSON.stringify(fallback, null, 2)}`,
      dto.objective ? `用户目标：${dto.objective}` : '',
      dto.extraInstructions ? `额外要求：${dto.extraInstructions}` : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  private buildFallbackPlan(
    project: ProjectRow,
    account: AccountRow,
    latestAnalysis: AnalysisRunRow | null,
    dto: GenerateOperationPlanDto
  ): PlanResult {
    const baseDate = new Date();
    const periodDays = dto.periodDays && dto.periodDays > 0 ? Math.min(dto.periodDays, 90) : 30;
    const periodStart = this.startOfDay(baseDate);
    const periodEnd = this.addDaysToDate(periodStart, periodDays - 1);
    const objective = dto.objective || account.conversionGoal || '提升账号内容质量和转化效率';
    const strategySummary = latestAnalysis?.summary || `围绕 ${project.industry ?? '项目行业'} 继续强化账号定位与内容栏目。`;

    return {
      title: dto.title || `${account.accountName} 30天运营方案`,
      objective,
      strategySummary,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      items: [
        {
          itemType: 'profile',
          title: '账号资料页优化',
          description: '补全头像、简介、置顶内容和转化入口。',
          priority: 'high',
          dueDate: this.addDaysToDate(periodStart, 2).toISOString(),
          status: 'todo'
        },
        {
          itemType: 'content',
          title: '建立内容栏目',
          description: '围绕种草、知识、转化三个方向整理栏目。',
          priority: 'high',
          dueDate: this.addDaysToDate(periodStart, 5).toISOString(),
          status: 'todo'
        },
        {
          itemType: 'benchmark',
          title: '对标账号复盘',
          description: '复盘 3 个竞品账号的标题、封面、节奏和转化。',
          priority: 'medium',
          dueDate: this.addDaysToDate(periodStart, 8).toISOString(),
          status: 'todo'
        },
        {
          itemType: 'review',
          title: '第 1 次阶段复盘',
          description: '总结前 2 周内容表现，调整栏目和频率。',
          priority: 'medium',
          dueDate: this.addDaysToDate(periodStart, 14).toISOString(),
          status: 'todo'
        }
      ]
    };
  }

  private parseIntelligenceResult(value: unknown): IntelligenceResult | null {
    if (!value || typeof value !== 'object') {
      return null;
    }

    const result = value as Partial<IntelligenceResult>;
    if (!result.summary || !result.profileDiagnosis || !result.operationPlan) {
      return null;
    }

    return {
      summary: String(result.summary),
      profileDiagnosis: {
        positioning: String(result.profileDiagnosis.positioning ?? ''),
        audience: String(result.profileDiagnosis.audience ?? ''),
        conversion: String(result.profileDiagnosis.conversion ?? '')
      },
      contentDiagnosis: {
        contentPillars: Array.isArray(result.contentDiagnosis?.contentPillars)
          ? result.contentDiagnosis.contentPillars.map(String)
          : [],
        strengths: Array.isArray(result.contentDiagnosis?.strengths) ? result.contentDiagnosis.strengths.map(String) : [],
        weaknesses: Array.isArray(result.contentDiagnosis?.weaknesses) ? result.contentDiagnosis.weaknesses.map(String) : []
      },
      competitorBenchmark: {
        findings: Array.isArray(result.competitorBenchmark?.findings)
          ? result.competitorBenchmark.findings.map(String)
          : [],
        patterns: Array.isArray(result.competitorBenchmark?.patterns)
          ? result.competitorBenchmark.patterns.map(String)
          : []
      },
      gapAnalysis: {
        criticalGaps: Array.isArray(result.gapAnalysis?.criticalGaps) ? result.gapAnalysis.criticalGaps.map(String) : [],
        quickWins: Array.isArray(result.gapAnalysis?.quickWins) ? result.gapAnalysis.quickWins.map(String) : []
      },
      operationPlan: {
        strategy: String(result.operationPlan.strategy ?? ''),
        cadence: String(result.operationPlan.cadence ?? ''),
        contentDirections: Array.isArray(result.operationPlan?.contentDirections)
          ? result.operationPlan.contentDirections.map(String)
          : [],
        actions: Array.isArray(result.operationPlan?.actions)
          ? result.operationPlan.actions.map((item) => ({
              itemType: String((item as OperationItemInput).itemType ?? 'content'),
              title: String((item as OperationItemInput).title ?? ''),
              description: (item as OperationItemInput).description ?? null,
              priority: (item as OperationItemInput).priority ?? 'medium',
              dueDate: (item as OperationItemInput).dueDate ?? null,
              status: (item as OperationItemInput).status ?? 'todo'
            }))
          : [],
        metrics: Array.isArray(result.operationPlan?.metrics) ? result.operationPlan.metrics.map(String) : []
      },
      evidence: {
        currentAccount: typeof result.evidence?.currentAccount === 'object' ? result.evidence.currentAccount : {},
        snapshot: typeof result.evidence?.snapshot === 'object' ? result.evidence.snapshot : null,
        competitors: Array.isArray(result.evidence?.competitors) ? result.evidence.competitors.map((item) => item as Record<string, unknown>) : []
      }
    };
  }

  private parsePlanResult(value: unknown): PlanResult | null {
    if (!value || typeof value !== 'object') {
      return null;
    }

    const result = value as Partial<PlanResult>;
    if (!result.title || !result.strategySummary || !result.periodStart || !result.periodEnd) {
      return null;
    }

    return {
      title: String(result.title),
      objective: String(result.objective ?? ''),
      strategySummary: String(result.strategySummary),
      periodStart: String(result.periodStart),
      periodEnd: String(result.periodEnd),
      items: Array.isArray(result.items)
        ? result.items.map((item) => ({
            itemType: String(item.itemType ?? 'content'),
            title: String(item.title ?? ''),
            description: item.description ?? null,
            priority: item.priority ?? 'medium',
            dueDate: item.dueDate ?? null,
            status: item.status ?? 'todo'
          }))
      : []
    };
  }

  private buildAnalysisProfile(input: {
    project: ProjectRow;
    account: AccountRow;
    publicProfile: PublicProfileRow | null;
    snapshot: SnapshotRow | null;
    competitors: CompetitorRow[];
    result: IntelligenceResult;
    analysisRunId: bigint;
    status: string;
    aiStatus: string;
    extraInstructions?: string | null;
  }): AccountAnalysisProfile {
    const confidence = this.inferProfileConfidence(input.aiStatus, input.result);
    const evidenceIds = this.collectProfileEvidenceIds(input.publicProfile, input.snapshot, input.competitors, input.analysisRunId);
    const missingData = this.collectMissingProfileData(input.account, input.publicProfile, input.snapshot, input.competitors);
    const competitorSummary = input.competitors.map((competitor) => ({
      accountId: competitor.id.toString(),
      accountName: competitor.accountName,
      reason: competitor.reason ?? '已纳入对标参考'
    }));

    return {
      identity: {
        projectId: input.project.id.toString(),
        accountId: input.account.id.toString(),
        accountName: input.publicProfile?.accountName ?? input.account.accountName,
        accountHandle: input.account.handle ?? null,
        accountHomepageUrl: input.publicProfile?.homepageUrl ?? input.account.homepageUrl ?? null
      },
      sourceSummary: {
        sourceType: input.publicProfile ? 'public_profile_analysis' : input.snapshot ? 'snapshot_analysis' : 'account_analysis',
        sourceMethod: input.aiStatus === 'success' ? 'ai_reasoning' : 'fallback_reasoning',
        confidence,
        evidenceIds,
        analyzedAt: new Date().toISOString(),
        notes: input.extraInstructions ?? null
      },
      audienceProfile: {
        primaryAudience: input.result.profileDiagnosis.audience || input.account.targetAudience || input.project.targetCustomer || '待补充',
        secondaryAudiences: this.splitProfileItems(input.account.targetAudience, input.project.targetCustomer),
        painPoints: this.deriveProfileClaims([
          input.result.profileDiagnosis.audience,
          input.result.gapAnalysis.criticalGaps.join('、'),
          input.project.description
        ]),
        motivations: this.deriveProfileClaims([
          input.result.summary,
          input.result.profileDiagnosis.conversion,
          input.account.conversionGoal
        ]),
        objections: this.deriveProfileClaims([
          ...input.result.gapAnalysis.criticalGaps,
          input.account.positioning,
          input.account.contentStyle
        ]),
        desiredOutcomes: this.deriveProfileClaims([
          input.result.profileDiagnosis.conversion,
          input.account.conversionGoal,
          input.project.mainProducts
        ]),
        decisionStage: this.inferDecisionStage(input.result)
      },
      businessProfile: {
        businessType: this.inferBusinessType(input.project, input.account, input.result),
        monetizationPaths: this.deriveProfileClaims([
          input.result.profileDiagnosis.conversion,
          input.account.conversionGoal,
          input.result.operationPlan.strategy
        ]),
        offerTypes: this.splitProfileItems(input.project.mainProducts, input.account.conversionGoal),
        priceBand: this.inferPriceBand(input.project, input.account),
        conversionGoal: input.account.conversionGoal || input.result.profileDiagnosis.conversion || '待补充',
        leadCapturePath: this.inferLeadCapturePath(input.account, input.result),
        salesModel: this.inferSalesModel(input.project, input.account, input.result)
      },
      positioningProfile: {
        positioningStatement: input.result.profileDiagnosis.positioning || input.account.positioning || input.project.brandKeywords || '待补充',
        coreValueProps: this.splitProfileItems(input.project.brandKeywords, input.account.positioning),
        differentiationPoints: this.deriveProfileClaims([
          ...input.result.competitorBenchmark.patterns,
          input.result.gapAnalysis.quickWins.join('、')
        ]),
        trustMechanisms: this.deriveProfileClaims([
          input.result.contentDiagnosis.strengths.join('、'),
          input.account.bio,
          input.account.verified ? '已认证' : ''
        ]),
        brandTone: input.account.contentStyle || input.project.description || '待补充'
      },
      contentProfile: {
        contentPillars: input.result.contentDiagnosis.contentPillars.length
          ? input.result.contentDiagnosis.contentPillars
          : this.deriveContentPillars(input.account, input.project),
        contentFormats: this.inferContentFormats(input.account, input.result),
        hookStyles: this.inferHookStyles(input.result),
        ctaStyles: this.inferCtaStyles(input.result, input.account),
        trustSignals: this.deriveProfileClaims([
          ...input.result.contentDiagnosis.strengths,
          ...input.result.competitorBenchmark.findings,
          input.account.verified ? '认证背书' : ''
        ]),
        frequencyHint: input.result.operationPlan.cadence || '待补充'
      },
      competitorProfile: {
        directCompetitors: competitorSummary,
        benchmarkAccounts: input.competitors.map((competitor) => ({
          accountName: competitor.accountName,
          whyBenchmark: competitor.reason || '同赛道内容和转化参考'
        })),
        competitiveEdge: input.result.gapAnalysis.quickWins[0] || input.result.competitorBenchmark.findings[0] || '待补充'
      },
      diagnosis: {
        strengths: input.result.contentDiagnosis.strengths,
        weaknesses: input.result.contentDiagnosis.weaknesses,
        opportunities: input.result.gapAnalysis.quickWins,
        risks: input.result.gapAnalysis.criticalGaps,
        missingData
      },
      summary: {
        mainConclusion: input.result.summary,
        keyRisks: input.result.gapAnalysis.criticalGaps,
        keyOpportunities: input.result.gapAnalysis.quickWins
      },
      confidence: {
        overall: confidence,
        fields: {
          audienceProfile: confidence,
          businessProfile: confidence,
          positioningProfile: confidence,
          contentProfile: confidence,
          competitorProfile: confidence,
          diagnosis: confidence
        }
      },
      lifecycle: {
        status: this.inferProfileLifecycleStatus(input.status, input.aiStatus),
        updatedAt: new Date().toISOString()
      }
    };
  }

  private inferProfileLifecycleStatus(runStatus: string, aiStatus: string): ProfileLifecycleStatus {
    if (aiStatus === 'success' && runStatus === 'success') {
      return 'ready';
    }

    if (aiStatus === 'success') {
      return 'partial';
    }

    return 'draft';
  }

  private inferProfileConfidence(aiStatus: string, result: IntelligenceResult): ProfileConfidence {
    if (aiStatus === 'success' && result.summary) {
      return 'high';
    }

    if (result.summary || result.profileDiagnosis.positioning || result.profileDiagnosis.audience) {
      return 'medium';
    }

    return 'low';
  }

  private collectProfileEvidenceIds(
    publicProfile: PublicProfileRow | null,
    snapshot: SnapshotRow | null,
    competitors: CompetitorRow[],
    analysisRunId?: bigint
  ) {
    const evidenceIds = new Set<string>();
    if (publicProfile) {
      evidenceIds.add('public-profile:account');
      if (publicProfile.sourceUrl) {
        evidenceIds.add(`public-profile-source:${publicProfile.sourceUrl}`);
      }
    }
    if (analysisRunId) {
      evidenceIds.add(`analysis-run:${analysisRunId.toString()}`);
    }
    if (snapshot) {
      evidenceIds.add(`snapshot:${snapshot.id.toString()}`);
    }
    for (const competitor of competitors) {
      evidenceIds.add(`competitor:${competitor.id.toString()}`);
    }
    return Array.from(evidenceIds);
  }

  private collectMissingProfileData(
    account: AccountRow,
    publicProfile: PublicProfileRow | null,
    snapshot: SnapshotRow | null,
    competitors: CompetitorRow[]
  ) {
    const missingData: string[] = [];
    if (!publicProfile?.accountName && !account.accountName) missingData.push('公开资料账号名缺失');
    if (!publicProfile?.bio && !account.bio && !account.positioning) missingData.push('公开资料简介缺失');
    if (!publicProfile?.followerCountLabel && !account.followerCount) missingData.push('公开资料粉丝数缺失');
    if (!publicProfile?.contentCountLabel && !account.contentCount) missingData.push('公开资料内容数缺失');
    if (!account.positioning) missingData.push('账号定位待补充');
    if (!account.targetAudience) missingData.push('目标受众待补充');
    if (!account.conversionGoal) missingData.push('转化目标待补充');
    if (!account.contentStyle) missingData.push('内容风格待补充');
    if (!snapshot) missingData.push('缺少最近快照');
    if (!competitors.length) missingData.push('缺少对标账号样本');
    return missingData;
  }

  private splitProfileItems(...values: Array<string | null | undefined>) {
    return values
      .flatMap((value) =>
        String(value ?? '')
          .split(/[、,，;；\n]/)
          .map((item) => item.trim())
      )
      .filter(Boolean)
      .slice(0, 8);
  }

  private deriveProfileClaims(values: Array<string | null | undefined>) {
    const claims = new Set<string>();
    for (const value of values) {
      for (const item of String(value ?? '')
        .split(/[、,，;；\n]/)
        .map((part) => part.trim())
        .filter(Boolean)) {
        claims.add(item);
      }
    }
    return Array.from(claims).slice(0, 8);
  }

  private inferDecisionStage(result: IntelligenceResult) {
    const summary = `${result.summary} ${result.profileDiagnosis.audience} ${result.profileDiagnosis.conversion}`;
    if (/转化|成交|咨询|留资|私信|下单/.test(summary)) {
      return '转化';
    }
    if (/比较|对比|选择|评估|筛选/.test(summary)) {
      return '比较';
    }
    if (/了解|认知|科普|种草|关注/.test(summary)) {
      return '认知';
    }
    return '未知';
  }

  private inferBusinessType(project: ProjectRow, account: AccountRow, result: IntelligenceResult) {
    const summary = `${project.industry ?? ''} ${project.description ?? ''} ${account.positioning ?? ''} ${result.summary}`;
    if (/门店|招商|加盟/.test(summary)) {
      return '招商加盟';
    }
    if (/咨询|顾问|培训|课程/.test(summary)) {
      return '知识服务';
    }
    if (/电商|商品|带货|成交|下单/.test(summary)) {
      return '电商销售';
    }
    if (/到店|门店|预约|私信/.test(summary)) {
      return '线索转化';
    }
    return '待补充';
  }

  private inferPriceBand(project: ProjectRow, account: AccountRow) {
    const summary = `${project.mainProducts ?? ''} ${account.conversionGoal ?? ''}`;
    if (/高客单|高端|定制|咨询|顾问|培训|课程/.test(summary)) {
      return '中高客单';
    }
    if (/低客单|引流|体验|团购/.test(summary)) {
      return '低客单';
    }
    return '待补充';
  }

  private inferLeadCapturePath(account: AccountRow, result: IntelligenceResult) {
    const summary = `${account.conversionGoal ?? ''} ${result.operationPlan.strategy} ${result.summary}`;
    if (/私信/.test(summary)) return '私信';
    if (/表单|留资/.test(summary)) return '表单留资';
    if (/到店|预约/.test(summary)) return '到店预约';
    if (/链接|小程序|店铺/.test(summary)) return '链接/店铺';
    return '待补充';
  }

  private inferSalesModel(project: ProjectRow, account: AccountRow, result: IntelligenceResult) {
    const summary = `${project.description ?? ''} ${account.conversionGoal ?? ''} ${result.summary}`;
    if (/招商|加盟/.test(summary)) return '招商加盟';
    if (/咨询|培训|课程/.test(summary)) return '咨询/知识付费';
    if (/到店|门店|服务/.test(summary)) return '到店服务';
    if (/电商|商品/.test(summary)) return '电商成交';
    return '待补充';
  }

  private inferContentFormats(account: AccountRow, result: IntelligenceResult) {
    const formats = new Set<string>();
    if (account.contentStyle) {
      formats.add(account.contentStyle);
    }
    if (result.contentDiagnosis.contentPillars.length) {
      formats.add('图文');
      formats.add('短视频');
    }
    return Array.from(formats).slice(0, 6);
  }

  private inferHookStyles(result: IntelligenceResult) {
    const styles = new Set<string>();
    for (const item of [...result.contentDiagnosis.strengths, ...result.competitorBenchmark.findings, ...result.gapAnalysis.quickWins]) {
      if (/案例|前后对比|结果/.test(item)) styles.add('结果展示');
      if (/痛点|问题|焦虑/.test(item)) styles.add('痛点切入');
      if (/科普|方法|步骤/.test(item)) styles.add('知识解释');
    }
    return Array.from(styles).slice(0, 6);
  }

  private inferCtaStyles(result: IntelligenceResult, account: AccountRow) {
    const ctas = new Set<string>();
    const summary = `${result.operationPlan.strategy} ${result.summary} ${account.conversionGoal ?? ''}`;
    if (/私信/.test(summary)) ctas.add('私信咨询');
    if (/预约|到店/.test(summary)) ctas.add('预约到店');
    if (/链接|表单|留资/.test(summary)) ctas.add('表单留资');
    if (/关注|收藏/.test(summary)) ctas.add('关注收藏');
    return Array.from(ctas).slice(0, 6);
  }

  private deriveContentPillars(account: AccountRow, project: ProjectRow) {
    const pillars = new Set<string>();
    if (account.contentStyle) {
      pillars.add(account.contentStyle.slice(0, 32));
    }
    if (project.brandKeywords) {
      pillars.add(project.brandKeywords.slice(0, 32));
    }
    pillars.add('账号种草');
    pillars.add('专业内容');
    pillars.add('转化引导');
    return Array.from(pillars);
  }

  private startOfDay(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private addDaysToDate(date: Date, days: number) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyzeAccountDto } from './dto/analyze-account.dto';
import { CreateCompetitorAccountDto } from './dto/create-competitor-account.dto';
import { GenerateOperationPlanDto } from './dto/generate-operation-plan.dto';
import { ResolveAccountUrlDto } from './dto/resolve-account-url.dto';
import { UpsertAccountSnapshotDto } from './dto/upsert-account-snapshot.dto';
import { UpdateCompetitorAccountDto } from './dto/update-competitor-account.dto';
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
    private readonly aiGatewayService: AiGatewayService
  ) {}

  async getDashboard(projectId: string, accountId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedAccountId = this.parseId(accountId, 'account');
    const project = await this.ensureProjectExists(parsedProjectId);
    const account = await this.getAccountOrThrow(parsedProjectId, parsedAccountId);

    const [snapshots, competitors, runs, plans] = await Promise.all([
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
      })
    ]);

    return {
      project: this.mapProject(project),
      account: this.mapAccount(account),
      snapshots: snapshots.map((item) => this.mapSnapshot(item)),
      competitors: competitors.map((item) => this.mapCompetitor(item)),
      analysisRuns: runs.map((item) => this.mapAnalysisRun(item)),
      operationPlans: plans.map((item) => this.mapPlan(item)),
      latestAnalysisRun: runs[0] ? this.mapAnalysisRun(runs[0]) : null,
      latestOperationPlan: plans[0] ? this.mapPlan(plans[0]) : null,
      capabilities: this.getCapabilities(account.platform)
    };
  }

  async resolveAccountUrl(projectId: string, dto: ResolveAccountUrlDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const project = await this.ensureProjectExists(parsedProjectId);
    const resolved = resolveAccountUrl(dto.url);
    const accountName = dto.accountName?.trim() || resolved.accountName;
    const homepageUrl = normalizeProfileUrl(resolved.profileUrl);
    let account: AccountRow | null = null;

    if (dto.createAccount) {
      const existing = await this.findExistingAccount(parsedProjectId, resolved.platform, homepageUrl, resolved.handle);
      account = existing
        ? await this.prisma.socialAccount.update({
            where: { id: existing.id },
            data: {
              platform: resolved.platform,
              accountName,
              handle: resolved.handle,
              homepageUrl,
              dataSource: 'resolved_url',
              lastSyncedAt: new Date(),
              authStatus: 'none'
            }
          })
        : await this.prisma.socialAccount.create({
            data: {
              projectId: parsedProjectId,
              platform: resolved.platform,
              accountName,
              handle: resolved.handle,
              homepageUrl,
              dataSource: 'resolved_url',
              authStatus: 'none'
            }
          });
    }

    return {
      project: this.mapProject(project),
      resolved,
      account: account ? this.mapAccount(account) : null
    };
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
        userPrompt: this.buildAnalysisPrompt(project, account, snapshot, competitors, dto.extraInstructions),
        context: {
          project: this.mapProject(project),
          account: this.mapAccount(account),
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

    const result = this.parseIntelligenceResult(aiResponse.output.json) ?? this.buildFallbackAnalysis(project, account, snapshot, competitors, dto.extraInstructions);
    const status = aiResponse.status === 'success' ? 'success' : 'failed';
    const summary = result.summary;

    const analysisRun = await this.prisma.accountAnalysisRun.create({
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

    return this.mapAnalysisRun(analysisRun);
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
    snapshot: SnapshotRow | null,
    competitors: CompetitorRow[],
    extraInstructions?: string
  ): IntelligenceResult {
    const missingProfile: string[] = [];
    if (!account.bio) missingProfile.push('简介不完整');
    if (!account.avatarUrl) missingProfile.push('头像缺失');
    if (!account.positioning) missingProfile.push('定位不明确');
    if (!account.conversionGoal) missingProfile.push('转化目标未定义');

    const contentPillars = this.deriveContentPillars(account, project);
    const currentSize = account.followerCount || 0;
    const strengthHint = currentSize > 10000 ? '已有一定粉丝基础，可围绕转化和复用内容体系扩展' : '账号规模较小，适合先打清晰定位和内容栏目';

    return {
      summary: `${account.accountName} 的账号基础已可用于运营，但当前仍有 ${missingProfile.length} 项关键信息需要补齐。`,
      profileDiagnosis: {
        positioning: account.positioning || `建议围绕 ${project.industry ?? '项目行业'} 重新梳理账号定位。`,
        audience: account.targetAudience || project.targetCustomer || '建议补全目标受众定义。',
        conversion: account.conversionGoal || '建议明确主页到私信、表单、店铺或链接的转化路径。'
      },
      contentDiagnosis: {
        contentPillars,
        strengths: [strengthHint, `平台为 ${account.platform}，适合匹配该平台的内容表达。`],
        weaknesses: missingProfile.length ? missingProfile : ['当前账号已有基础配置，但仍需持续补充内容样本。']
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
        strategy: account.positioning || `围绕 ${project.industry ?? '项目行业'} 建立清晰账号定位`,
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

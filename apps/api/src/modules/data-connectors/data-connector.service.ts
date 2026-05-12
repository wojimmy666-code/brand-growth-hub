import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AccountResolverConnector } from './account-resolver.connector';
import { CreateDataAcquisitionJobDto } from './dto/create-data-acquisition-job.dto';
import { RecordCompetitorObservationDto } from './dto/record-competitor-observation.dto';
import { RecordDataEvidenceDto } from './dto/record-data-evidence.dto';
import { DataConnectorRegistry } from './data-connector.registry';
import { PrismaService } from '../prisma/prisma.service';

type SocialAccountRow = Prisma.SocialAccountGetPayload<{
  select: {
    id: true;
    accountName: true;
    platform: true;
    handle: true;
    homepageUrl: true;
  };
}>;

@Injectable()
export class DataConnectorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountResolverConnector: AccountResolverConnector,
    private readonly registry: DataConnectorRegistry
  ) {}

  async resolveAccountUrl(projectId: string, dto: { url: string; createAccount?: boolean; accountName?: string }) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const project = await this.ensureProjectExists(parsedProjectId);
    const resolved = this.accountResolverConnector.resolve(dto.url);
    const accountName = dto.accountName?.trim() || resolved.accountName;
    const homepageUrl = resolved.profileUrl;
    let account: SocialAccountRow | null = null;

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
              authStatus: 'none',
              status: 'profile_incomplete'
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
              authStatus: 'none',
              status: 'profile_incomplete'
            }
          });
    }

    return {
      project: this.mapProject(project),
      resolved,
      account: account ? this.mapAccount(account) : null
    };
  }

  async createAcquisitionJob(projectId: string, dto: CreateDataAcquisitionJobDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);
    const accountId = dto.accountId ? this.parseId(dto.accountId, 'account') : null;

    if (accountId) {
      await this.getAccountOrThrow(parsedProjectId, accountId);
    }

    const descriptor = this.registry.get(dto.sourceType);
    const job = await this.prisma.dataAcquisitionJob.create({
      data: {
        projectId: parsedProjectId,
        accountId,
        platform: dto.platform,
        targetUrl: dto.targetUrl || null,
        targetType: dto.targetType,
        sourceType: dto.sourceType,
        sourceMethod: dto.sourceMethod || descriptor.sourceMethod,
        status: 'pending',
        requestedBy: dto.requestedBy ? this.parseId(dto.requestedBy, 'user') : null,
        requestPayload: dto.requestPayload === undefined ? undefined : (dto.requestPayload as Prisma.InputJsonValue)
      }
    });

    return this.mapAcquisitionJob(job);
  }

  async listAcquisitionJobs(projectId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const jobs = await this.prisma.dataAcquisitionJob.findMany({
      where: { projectId: parsedProjectId },
      orderBy: { createdAt: 'desc' }
    });

    return jobs.map((job) => this.mapAcquisitionJob(job));
  }

  async recordEvidence(projectId: string, dto: RecordDataEvidenceDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);
    const jobId = dto.jobId ? this.parseId(dto.jobId, 'job') : null;
    const accountId = dto.accountId ? this.parseId(dto.accountId, 'account') : null;

    if (jobId) {
      await this.getJobOrThrow(parsedProjectId, jobId);
    }
    if (accountId) {
      await this.getAccountOrThrow(parsedProjectId, accountId);
    }

    const evidence = await this.prisma.dataEvidence.create({
      data: {
        projectId: parsedProjectId,
        jobId,
        accountId,
        evidenceType: dto.evidenceType,
        sourceType: dto.sourceType || 'manual_input',
        sourceMethod: dto.sourceMethod || null,
        confidence: dto.confidence || 'unknown',
        confirmedByUser: dto.confirmedByUser ?? false,
        title: dto.title || null,
        url: dto.url || null,
        fileUrl: dto.fileUrl || null,
        rawText: dto.rawText || null,
        rawJson: dto.rawJson === undefined ? undefined : (dto.rawJson as Prisma.InputJsonValue)
      }
    });

    return this.mapEvidence(evidence);
  }

  async listEvidence(projectId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const evidence = await this.prisma.dataEvidence.findMany({
      where: { projectId: parsedProjectId },
      orderBy: { capturedAt: 'desc' }
    });

    return evidence.map((item) => this.mapEvidence(item));
  }

  async recordCompetitorObservation(projectId: string, dto: RecordCompetitorObservationDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);
    const competitorId = this.parseId(dto.competitorId, 'competitor');
    const jobId = dto.jobId ? this.parseId(dto.jobId, 'job') : null;

    await this.getCompetitorOrThrow(parsedProjectId, competitorId);
    if (jobId) {
      await this.getJobOrThrow(parsedProjectId, jobId);
    }

    const observation = await this.prisma.competitorObservation.create({
      data: {
        projectId: parsedProjectId,
        competitorId,
        jobId,
        positioning: dto.positioning || null,
        contentStyle: dto.contentStyle || null,
        topicPatterns: dto.topicPatterns === undefined ? undefined : (dto.topicPatterns as Prisma.InputJsonValue),
        titlePatterns: dto.titlePatterns === undefined ? undefined : (dto.titlePatterns as Prisma.InputJsonValue),
        coverStyle: dto.coverStyle || null,
        conversionPath: dto.conversionPath || null,
        strengths: dto.strengths === undefined ? undefined : (dto.strengths as Prisma.InputJsonValue),
        weaknesses: dto.weaknesses === undefined ? undefined : (dto.weaknesses as Prisma.InputJsonValue),
        evidenceIds: dto.evidenceIds === undefined ? undefined : (dto.evidenceIds as Prisma.InputJsonValue),
        sourceType: dto.sourceType || 'browser_observation',
        sourceMethod: dto.sourceMethod || null,
        confidence: dto.confidence || 'unknown',
        confirmedByUser: dto.confirmedByUser ?? false
      }
    });

    return this.mapObservation(observation);
  }

  async listCompetitorObservations(projectId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const observations = await this.prisma.competitorObservation.findMany({
      where: { projectId: parsedProjectId },
      orderBy: { createdAt: 'desc' }
    });

    return observations.map((item) => this.mapObservation(item));
  }

  private async ensureProjectExists(projectId: bigint) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project ${projectId.toString()} not found`);
    }
    return project;
  }

  private async getAccountOrThrow(projectId: bigint, accountId: bigint) {
    const account = await this.prisma.socialAccount.findFirst({
      where: { id: accountId, projectId }
    });

    if (!account) {
      throw new NotFoundException(`Account ${accountId.toString()} not found`);
    }

    return account;
  }

  private async getJobOrThrow(projectId: bigint, jobId: bigint) {
    const job = await this.prisma.dataAcquisitionJob.findFirst({
      where: { id: jobId, projectId }
    });

    if (!job) {
      throw new NotFoundException(`Data acquisition job ${jobId.toString()} not found`);
    }

    return job;
  }

  private async getCompetitorOrThrow(projectId: bigint, competitorId: bigint) {
    const competitor = await this.prisma.competitorAccount.findFirst({
      where: { id: competitorId, projectId }
    });

    if (!competitor) {
      throw new NotFoundException(`Competitor ${competitorId.toString()} not found`);
    }

    return competitor;
  }

  private async findExistingAccount(projectId: bigint, platform: string, homepageUrl: string, handle: string | null) {
    const filters: Prisma.SocialAccountWhereInput[] = [{ homepageUrl }, { platform, homepageUrl }];
    if (handle) {
      filters.push({ handle });
    }

    return this.prisma.socialAccount.findFirst({
      where: {
        projectId,
        OR: filters
      }
    });
  }

  private mapProject(project: { id: bigint; name: string; industry: string | null; description: string | null }) {
    return {
      id: project.id.toString(),
      name: project.name,
      industry: project.industry,
      description: project.description
    };
  }

  private mapAccount(account: { id: bigint; accountName: string; platform: string; handle: string | null; homepageUrl: string | null }) {
    return {
      id: account.id.toString(),
      accountName: account.accountName,
      platform: account.platform,
      handle: account.handle,
      homepageUrl: account.homepageUrl
    };
  }

  private mapAcquisitionJob(job: {
    id: bigint;
    projectId: bigint;
    accountId: bigint | null;
    platform: string;
    targetUrl: string | null;
    targetType: string;
    sourceType: string;
    sourceMethod: string | null;
    status: string;
    requestedBy: bigint | null;
    requestPayload: Prisma.JsonValue | null;
    resultSummary: string | null;
    errorMessage: string | null;
    createdAt: Date;
    completedAt: Date | null;
  }) {
    return {
      id: job.id.toString(),
      projectId: job.projectId.toString(),
      accountId: job.accountId?.toString() ?? null,
      platform: job.platform,
      targetUrl: job.targetUrl,
      targetType: job.targetType,
      sourceType: job.sourceType,
      sourceMethod: job.sourceMethod,
      status: job.status,
      requestedBy: job.requestedBy?.toString() ?? null,
      requestPayload: job.requestPayload,
      resultSummary: job.resultSummary,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt?.toISOString() ?? null
    };
  }

  private mapEvidence(evidence: {
    id: bigint;
    projectId: bigint;
    jobId: bigint | null;
    accountId: bigint | null;
    evidenceType: string;
    sourceType: string;
    sourceMethod: string | null;
    confidence: string;
    confirmedByUser: boolean;
    title: string | null;
    url: string | null;
    fileUrl: string | null;
    rawText: string | null;
    rawJson: Prisma.JsonValue | null;
    capturedAt: Date;
    createdAt: Date;
  }) {
    return {
      id: evidence.id.toString(),
      projectId: evidence.projectId.toString(),
      jobId: evidence.jobId?.toString() ?? null,
      accountId: evidence.accountId?.toString() ?? null,
      evidenceType: evidence.evidenceType,
      sourceType: evidence.sourceType,
      sourceMethod: evidence.sourceMethod,
      confidence: evidence.confidence,
      confirmedByUser: evidence.confirmedByUser,
      title: evidence.title,
      url: evidence.url,
      fileUrl: evidence.fileUrl,
      rawText: evidence.rawText,
      rawJson: evidence.rawJson,
      capturedAt: evidence.capturedAt.toISOString(),
      createdAt: evidence.createdAt.toISOString()
    };
  }

  private mapObservation(observation: {
    id: bigint;
    projectId: bigint;
    competitorId: bigint;
    jobId: bigint | null;
    positioning: string | null;
    contentStyle: string | null;
    topicPatterns: Prisma.JsonValue | null;
    titlePatterns: Prisma.JsonValue | null;
    coverStyle: string | null;
    conversionPath: string | null;
    strengths: Prisma.JsonValue | null;
    weaknesses: Prisma.JsonValue | null;
    evidenceIds: Prisma.JsonValue | null;
    sourceType: string;
    sourceMethod: string | null;
    confidence: string;
    confirmedByUser: boolean;
    createdAt: Date;
  }) {
    return {
      id: observation.id.toString(),
      projectId: observation.projectId.toString(),
      competitorId: observation.competitorId.toString(),
      jobId: observation.jobId?.toString() ?? null,
      positioning: observation.positioning,
      contentStyle: observation.contentStyle,
      topicPatterns: observation.topicPatterns,
      titlePatterns: observation.titlePatterns,
      coverStyle: observation.coverStyle,
      conversionPath: observation.conversionPath,
      strengths: observation.strengths,
      weaknesses: observation.weaknesses,
      evidenceIds: observation.evidenceIds,
      sourceType: observation.sourceType,
      sourceMethod: observation.sourceMethod,
      confidence: observation.confidence,
      confirmedByUser: observation.confirmedByUser,
      createdAt: observation.createdAt.toISOString()
    };
  }

  private parseId(value: string, label: string) {
    try {
      const parsed = BigInt(value);
      if (parsed <= 0n) {
        throw new BadRequestException(`${label} id must be positive`);
      }
      return parsed;
    } catch {
      throw new BadRequestException(`${label} id is invalid`);
    }
  }
}

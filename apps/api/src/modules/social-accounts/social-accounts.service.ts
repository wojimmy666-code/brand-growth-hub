import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSocialAccountDto } from './dto/create-social-account.dto';
import { UpdateSocialAccountDto } from './dto/update-social-account.dto';

type AccountRow = Prisma.SocialAccountGetPayload<{
  select: {
    id: true;
    projectId: true;
    platform: true;
    accountName: true;
    handle: true;
    avatarUrl: true;
    bio: true;
    verified: true;
    homepageUrl: true;
    positioning: true;
    targetAudience: true;
    contentStyle: true;
    conversionGoal: true;
    followerCount: true;
    followingCount: true;
    contentCount: true;
    dataSource: true;
    extra: true;
    status: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

function toAccountResponse(account: AccountRow) {
  return {
    id: account.id.toString(),
    projectId: account.projectId.toString(),
    platform: account.platform,
    accountName: account.accountName,
    homepageUrl: account.homepageUrl,
    handle: account.handle,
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
    dataSource: account.dataSource,
    extra: account.extra,
    status: account.status,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString()
  };
}

@Injectable()
export class SocialAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async listByProjectId(projectId: string) {
    const parsedProjectId = this.parseProjectId(projectId);
    await this.ensureProjectExists(parsedProjectId);

    const accounts = await this.prisma.socialAccount.findMany({
      where: { projectId: parsedProjectId },
      orderBy: { createdAt: 'desc' }
    });

    return accounts.map(toAccountResponse);
  }

  async create(projectId: string, dto: CreateSocialAccountDto) {
    const parsedProjectId = this.parseProjectId(projectId);
    await this.ensureProjectExists(parsedProjectId);

    const account = await this.prisma.socialAccount.create({
      data: {
        projectId: parsedProjectId,
        platform: dto.platform,
        accountName: dto.accountName,
        homepageUrl: dto.homepageUrl || null,
        positioning: dto.positioning || null,
        targetAudience: dto.targetAudience || null,
        contentStyle: dto.contentStyle || null,
        conversionGoal: dto.conversionGoal || null,
        followerCount: dto.followerCount ?? 0,
        status: dto.status ?? 'active',
        extra: dto.extra === undefined ? undefined : (dto.extra as Prisma.InputJsonValue)
      }
    });

    return toAccountResponse(account);
  }

  async update(projectId: string, accountId: string, dto: UpdateSocialAccountDto) {
    const parsedProjectId = this.parseProjectId(projectId);
    const parsedAccountId = this.parseProjectId(accountId);
    await this.ensureProjectExists(parsedProjectId);
    const account = await this.prisma.socialAccount.findFirst({
      where: {
        id: parsedAccountId,
        projectId: parsedProjectId
      }
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    const updatedAccount = await this.prisma.socialAccount.update({
      where: { id: parsedAccountId },
      data: {
        ...(dto.platform !== undefined ? { platform: dto.platform } : {}),
        ...(dto.accountName !== undefined ? { accountName: dto.accountName } : {}),
        ...(dto.homepageUrl !== undefined ? { homepageUrl: dto.homepageUrl || null } : {}),
        ...(dto.positioning !== undefined ? { positioning: dto.positioning || null } : {}),
        ...(dto.targetAudience !== undefined ? { targetAudience: dto.targetAudience || null } : {}),
        ...(dto.contentStyle !== undefined ? { contentStyle: dto.contentStyle || null } : {}),
        ...(dto.conversionGoal !== undefined ? { conversionGoal: dto.conversionGoal || null } : {}),
        ...(dto.followerCount !== undefined ? { followerCount: dto.followerCount } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.extra !== undefined ? { extra: dto.extra as Prisma.InputJsonValue } : {})
      }
    });

    return toAccountResponse(updatedAccount);
  }

  async importPublicProfile(
    projectId: string,
    accountId: string,
    dto: {
      accountName?: string;
      homepageUrl?: string;
      bio?: string;
      sourceUrl?: string;
      sourceType?: string;
      sourceMethod?: string;
      confidence?: string;
      followerCountLabel?: string;
      followingCountLabel?: string;
      contentCountLabel?: string;
      contentCountStatus?: string;
      note?: string;
    }
  ) {
    const parsedProjectId = this.parseProjectId(projectId);
    const parsedAccountId = this.parseProjectId(accountId);
    await this.ensureProjectExists(parsedProjectId);
    const account = await this.prisma.socialAccount.findFirst({
      where: {
        id: parsedAccountId,
        projectId: parsedProjectId
      }
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    const extra = {
      ...(this.toPlainObject(account.extra) ?? {}),
      publicProfile: {
        sourceUrl: dto.sourceUrl ?? null,
        sourceType: dto.sourceType ?? 'manual_input',
        sourceMethod: dto.sourceMethod ?? 'manual_import',
        confidence: dto.confidence ?? 'unknown',
        accountName: dto.accountName ?? account.accountName,
        homepageUrl: dto.homepageUrl ?? account.homepageUrl ?? null,
        bio: dto.bio ?? account.positioning ?? null,
        followerCountLabel: dto.followerCountLabel ?? null,
        followingCountLabel: dto.followingCountLabel ?? null,
        contentCountLabel: dto.contentCountLabel ?? '待补充',
        contentCountStatus: dto.contentCountStatus ?? 'pending',
        note: dto.note ?? null,
        capturedAt: new Date().toISOString()
      }
    };

    const updatedAccount = await this.prisma.socialAccount.update({
      where: { id: parsedAccountId },
      data: {
        accountName: dto.accountName ?? account.accountName,
        homepageUrl: dto.homepageUrl !== undefined ? dto.homepageUrl || null : account.homepageUrl,
        bio: dto.bio !== undefined ? dto.bio || null : account.bio,
        dataSource: 'public_profile_import',
        lastSyncedAt: new Date(),
        extra: extra as Prisma.InputJsonValue
      }
    });

    return toAccountResponse(updatedAccount);
  }

  async deactivate(projectId: string, accountId: string) {
    return this.update(projectId, accountId, { status: 'inactive' });
  }

  private parseProjectId(id: string) {
    try {
      return BigInt(id);
    } catch {
      throw new BadRequestException(`Invalid id: ${id}`);
    }
  }

  private async ensureProjectExists(id: bigint) {
    const exists = await this.prisma.project.findUnique({
      where: { id },
      select: { id: true }
    });

    if (!exists) {
      throw new NotFoundException(`Project not found: ${id.toString()}`);
    }
  }

  private toPlainObject(value: Prisma.JsonValue | null) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }

    return value as Record<string, unknown>;
  }
}

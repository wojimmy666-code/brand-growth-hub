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
    homepageUrl: true;
    positioning: true;
    targetAudience: true;
    contentStyle: true;
    conversionGoal: true;
    followerCount: true;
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
    positioning: account.positioning,
    targetAudience: account.targetAudience,
    contentStyle: account.contentStyle,
    conversionGoal: account.conversionGoal,
    followerCount: account.followerCount,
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
        status: dto.status ?? 'active'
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
        ...(dto.status !== undefined ? { status: dto.status } : {})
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
}

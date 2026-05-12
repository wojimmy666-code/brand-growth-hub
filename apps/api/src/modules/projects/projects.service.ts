import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectQueryDto } from './dto/project-query.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

type ProjectRow = Prisma.ProjectGetPayload<{
  include: {
    _count: {
      select: {
        accounts: true;
        assets: true;
        contentTasks: true;
        calendarItems: true;
      };
    };
    brandProfile: true;
  };
}>;

function toProjectResponse(project: ProjectRow) {
  return {
    id: project.id.toString(),
    name: project.name,
    industry: project.industry,
    description: project.description,
    targetCustomer: project.targetCustomer,
    mainProducts: project.mainProducts,
    brandKeywords: project.brandKeywords,
    status: project.status,
    createdBy: project.createdBy?.toString() ?? null,
    updatedBy: project.updatedBy?.toString() ?? null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    brandProfileId: project.brandProfile?.id.toString() ?? null,
    accountCount: project._count.accounts,
    assetCount: project._count.assets,
    contentTaskCount: project._count.contentTasks,
    calendarItemCount: project._count.calendarItems
  };
}

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ProjectQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const where: Prisma.ProjectWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.industry ? { industry: query.industry } : {}),
      ...(query.keyword
        ? {
            OR: [
              { name: { contains: query.keyword, mode: 'insensitive' } },
              { description: { contains: query.keyword, mode: 'insensitive' } },
              { targetCustomer: { contains: query.keyword, mode: 'insensitive' } },
              { mainProducts: { contains: query.keyword, mode: 'insensitive' } },
              { brandKeywords: { contains: query.keyword, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.project.count({ where }),
      this.prisma.project.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: {
            select: {
              accounts: true,
              assets: true,
              contentTasks: true,
              calendarItems: true
            }
          },
          brandProfile: true
        }
      })
    ]);

    return {
      items: items.map(toProjectResponse),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async getById(id: string) {
    const projectId = this.parseProjectId(id);
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        _count: {
          select: {
            accounts: true,
            assets: true,
            contentTasks: true,
            calendarItems: true
          }
        },
        brandProfile: true,
        accounts: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!project) {
      throw new NotFoundException(`Project not found: ${id}`);
    }

    return {
      ...toProjectResponse(project),
      accounts: project.accounts.map((account) => ({
        id: account.id.toString(),
        platform: account.platform,
        accountName: account.accountName,
        status: account.status,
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
        extra: account.extra
      })),
      brandProfile: project.brandProfile
        ? {
            id: project.brandProfile.id.toString(),
            brandName: project.brandProfile.brandName,
            brandStory: project.brandProfile.brandStory,
            coreSellingPoints: project.brandProfile.coreSellingPoints,
            targetAudience: project.brandProfile.targetAudience,
            priceRange: project.brandProfile.priceRange,
            conversionPath: project.brandProfile.conversionPath,
            commonQuestions: project.brandProfile.commonQuestions,
            competitorInfo: project.brandProfile.competitorInfo,
            contentConstraints: project.brandProfile.contentConstraints,
            toneStyle: project.brandProfile.toneStyle,
            visualStyle: project.brandProfile.visualStyle,
            extra: project.brandProfile.extra
          }
        : null
    };
  }

  async create(dto: CreateProjectDto, userId?: string) {
    if (!dto.name) {
      throw new BadRequestException('Project name is required');
    }

    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        industry: dto.industry || null,
        description: dto.description || null,
        targetCustomer: dto.targetCustomer || null,
        mainProducts: dto.mainProducts || null,
        brandKeywords: dto.brandKeywords || null,
        status: dto.status ?? 'active',
        createdBy: userId ? BigInt(userId) : null,
        updatedBy: userId ? BigInt(userId) : null
      },
      include: {
        _count: {
          select: {
            accounts: true,
            assets: true,
            contentTasks: true,
            calendarItems: true
          }
        },
        brandProfile: true
      }
    });

    return toProjectResponse(project);
  }

  async update(id: string, dto: UpdateProjectDto, userId?: string) {
    const projectId = this.parseProjectId(id);
    await this.ensureProjectExists(projectId);

    const project = await this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.industry !== undefined ? { industry: dto.industry || null } : {}),
        ...(dto.description !== undefined ? { description: dto.description || null } : {}),
        ...(dto.targetCustomer !== undefined ? { targetCustomer: dto.targetCustomer || null } : {}),
        ...(dto.mainProducts !== undefined ? { mainProducts: dto.mainProducts || null } : {}),
        ...(dto.brandKeywords !== undefined ? { brandKeywords: dto.brandKeywords || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        updatedBy: userId ? BigInt(userId) : null
      },
      include: {
        _count: {
          select: {
            accounts: true,
            assets: true,
            contentTasks: true,
            calendarItems: true
          }
        },
        brandProfile: true
      }
    });

    return toProjectResponse(project);
  }

  async archive(id: string, userId?: string) {
    return this.update(id, { status: 'archived' }, userId);
  }

  async restore(id: string, userId?: string) {
    return this.update(id, { status: 'active' }, userId);
  }

  private parseProjectId(id: string) {
    try {
      return BigInt(id);
    } catch {
      throw new BadRequestException(`Invalid project id: ${id}`);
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

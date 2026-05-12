import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertBrandProfileDto } from './dto/upsert-brand-profile.dto';

type BrandProfileRow = Prisma.BrandProfileGetPayload<{
  include: {
    project: true;
  };
}>;

function toBrandProfileResponse(brandProfile: BrandProfileRow) {
  return {
    id: brandProfile.id.toString(),
    projectId: brandProfile.projectId.toString(),
    brandName: brandProfile.brandName,
    brandStory: brandProfile.brandStory,
    coreSellingPoints: brandProfile.coreSellingPoints,
    targetAudience: brandProfile.targetAudience,
    priceRange: brandProfile.priceRange,
    conversionPath: brandProfile.conversionPath,
    commonQuestions: brandProfile.commonQuestions,
    competitorInfo: brandProfile.competitorInfo,
    contentConstraints: brandProfile.contentConstraints,
    toneStyle: brandProfile.toneStyle,
    visualStyle: brandProfile.visualStyle,
    extra: brandProfile.extra,
    createdAt: brandProfile.createdAt.toISOString(),
    updatedAt: brandProfile.updatedAt.toISOString()
  };
}

@Injectable()
export class BrandProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async getByProjectId(projectId: string) {
    const parsedProjectId = this.parseProjectId(projectId);
    await this.ensureProjectExists(parsedProjectId);

    const brandProfile = await this.prisma.brandProfile.findUnique({
      where: { projectId: parsedProjectId },
      include: { project: true }
    });

    if (!brandProfile) {
      return null;
    }

    return toBrandProfileResponse(brandProfile);
  }

  async upsertByProjectId(projectId: string, dto: UpsertBrandProfileDto) {
    const parsedProjectId = this.parseProjectId(projectId);
    await this.ensureProjectExists(parsedProjectId);

    const brandProfile = await this.prisma.brandProfile.upsert({
      where: { projectId: parsedProjectId },
      create: {
        projectId: parsedProjectId,
        brandName: dto.brandName ?? null,
        brandStory: dto.brandStory ?? null,
        coreSellingPoints: dto.coreSellingPoints ?? null,
        targetAudience: dto.targetAudience ?? null,
        priceRange: dto.priceRange ?? null,
        conversionPath: dto.conversionPath ?? null,
        commonQuestions: dto.commonQuestions ?? null,
        competitorInfo: dto.competitorInfo ?? null,
        contentConstraints: dto.contentConstraints ?? null,
        toneStyle: dto.toneStyle ?? null,
        visualStyle: dto.visualStyle ?? null
      },
      update: {
        ...(dto.brandName !== undefined ? { brandName: dto.brandName || null } : {}),
        ...(dto.brandStory !== undefined ? { brandStory: dto.brandStory || null } : {}),
        ...(dto.coreSellingPoints !== undefined ? { coreSellingPoints: dto.coreSellingPoints || null } : {}),
        ...(dto.targetAudience !== undefined ? { targetAudience: dto.targetAudience || null } : {}),
        ...(dto.priceRange !== undefined ? { priceRange: dto.priceRange || null } : {}),
        ...(dto.conversionPath !== undefined ? { conversionPath: dto.conversionPath || null } : {}),
        ...(dto.commonQuestions !== undefined ? { commonQuestions: dto.commonQuestions || null } : {}),
        ...(dto.competitorInfo !== undefined ? { competitorInfo: dto.competitorInfo || null } : {}),
        ...(dto.contentConstraints !== undefined ? { contentConstraints: dto.contentConstraints || null } : {}),
        ...(dto.toneStyle !== undefined ? { toneStyle: dto.toneStyle || null } : {}),
        ...(dto.visualStyle !== undefined ? { visualStyle: dto.visualStyle || null } : {})
      },
      include: { project: true }
    });

    return toBrandProfileResponse(brandProfile);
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

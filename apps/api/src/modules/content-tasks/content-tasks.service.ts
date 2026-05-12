import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AIRequest, AiTaskType, ContentTaskStatus } from '@bgh/shared';
import { randomUUID } from 'crypto';
import { AiGatewayService } from '../ai-gateway/ai-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContentTaskDto } from './dto/create-content-task.dto';
import { ContentTaskQueryDto } from './dto/content-task-query.dto';
import { ContentTaskStatusDto } from './dto/content-task-status.dto';
import { GenerateContentDto } from './dto/generate-content.dto';
import { UpdateContentTaskDto } from './dto/update-content-task.dto';

const CONTENT_TASK_STATUS_VALUES = ['draft', 'planning', 'generated', 'editing', 'ready', 'published', 'reviewed', 'archived'] as const;

type ContentTaskSummaryRow = Prisma.ContentTaskGetPayload<{
  include: {
    account: {
      select: {
        id: true;
        platform: true;
        accountName: true;
      };
    };
    _count: {
      select: {
        versions: true;
        calendarItems: true;
        metrics: true;
        reviews: true;
      };
    };
    versions: {
      orderBy: {
        versionNo: 'desc';
      };
      take: 1;
      select: {
        id: true;
        versionNo: true;
        versionType: true;
        title: true;
        isCurrent: true;
        createdAt: true;
      };
    };
  };
}>;

type ContentTaskDetailRow = Prisma.ContentTaskGetPayload<{
  include: {
    project: {
      select: {
        id: true;
        name: true;
        industry: true;
        description: true;
        targetCustomer: true;
        mainProducts: true;
        brandKeywords: true;
      };
    };
    account: {
      select: {
        id: true;
        platform: true;
        accountName: true;
      };
    };
    versions: {
      orderBy: {
        versionNo: 'desc';
      };
    };
    _count: {
      select: {
        versions: true;
        calendarItems: true;
        metrics: true;
        reviews: true;
      };
    };
  };
}>;

function toTaskSummary(task: ContentTaskSummaryRow) {
  const currentVersion = task.versions[0] ?? null;

  return {
    id: task.id.toString(),
    projectId: task.projectId.toString(),
    accountId: task.accountId?.toString() ?? null,
    platform: task.platform,
    contentType: task.contentType,
    contentGoal: task.contentGoal,
    title: task.title,
    topic: task.topic,
    targetAudience: task.targetAudience,
    requirement: task.requirement,
    status: task.status as ContentTaskStatus,
    publishStatus: task.publishStatus,
    approvalStatus: task.approvalStatus,
    plannedPublishAt: task.plannedPublishAt?.toISOString() ?? null,
    publishedAt: task.publishedAt?.toISOString() ?? null,
    score: task.score?.toString() ?? null,
    extra: task.extra,
    createdBy: task.createdBy?.toString() ?? null,
    updatedBy: task.updatedBy?.toString() ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    account: task.account
      ? {
          id: task.account.id.toString(),
          platform: task.account.platform,
          accountName: task.account.accountName
        }
      : null,
    versionCount: task._count.versions,
    calendarItemCount: task._count.calendarItems,
    metricCount: task._count.metrics,
    reviewCount: task._count.reviews,
    currentVersion: currentVersion
      ? {
          id: currentVersion.id.toString(),
          versionNo: currentVersion.versionNo,
          versionType: currentVersion.versionType,
          title: currentVersion.title,
          isCurrent: currentVersion.isCurrent,
          createdAt: currentVersion.createdAt.toISOString()
        }
      : null
  };
}

function toTaskDetail(task: ContentTaskDetailRow) {
  const currentVersion = task.versions.find((version) => version.isCurrent) ?? task.versions[0] ?? null;

  return {
    ...toTaskSummary({
      ...task,
      versions: task.versions.slice(0, 1)
    }),
    project: task.project,
    versions: task.versions.map((version) => ({
      id: version.id.toString(),
      contentTaskId: version.contentTaskId.toString(),
      versionNo: version.versionNo,
      versionType: version.versionType,
      title: version.title,
      body: version.body,
      script: version.script,
      storyboard: version.storyboard,
      imagePrompts: version.imagePrompts,
      videoPrompts: version.videoPrompts,
      hashtags: version.hashtags,
      cta: version.cta,
      aiRawOutput: version.aiRawOutput,
      humanEditedOutput: version.humanEditedOutput,
      isCurrent: version.isCurrent,
      createdBy: version.createdBy?.toString() ?? null,
      createdAt: version.createdAt.toISOString()
    })),
    currentVersion: currentVersion
      ? {
          id: currentVersion.id.toString(),
          contentTaskId: currentVersion.contentTaskId.toString(),
          versionNo: currentVersion.versionNo,
          versionType: currentVersion.versionType,
          title: currentVersion.title,
          body: currentVersion.body,
          script: currentVersion.script,
          storyboard: currentVersion.storyboard,
          imagePrompts: currentVersion.imagePrompts,
          videoPrompts: currentVersion.videoPrompts,
          hashtags: currentVersion.hashtags,
          cta: currentVersion.cta,
          aiRawOutput: currentVersion.aiRawOutput,
          humanEditedOutput: currentVersion.humanEditedOutput,
          isCurrent: currentVersion.isCurrent,
          createdBy: currentVersion.createdBy?.toString() ?? null,
          createdAt: currentVersion.createdAt.toISOString()
        }
      : null
  };
}

@Injectable()
export class ContentTasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiGatewayService: AiGatewayService
  ) {}

  async listByProjectId(projectId: string, query: ContentTaskQueryDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const accountId = query.accountId ? this.parseId(query.accountId, 'account') : undefined;
    const where: Prisma.ContentTaskWhereInput = {
      projectId: parsedProjectId,
      ...(accountId ? { accountId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.platform ? { platform: query.platform } : {}),
      ...(query.contentType ? { contentType: query.contentType } : {}),
      ...(query.publishStatus ? { publishStatus: query.publishStatus } : {}),
      ...(query.approvalStatus ? { approvalStatus: query.approvalStatus } : {}),
      ...(query.keyword
        ? {
            OR: [
              { title: { contains: query.keyword, mode: 'insensitive' } },
              { topic: { contains: query.keyword, mode: 'insensitive' } },
              { requirement: { contains: query.keyword, mode: 'insensitive' } },
              { targetAudience: { contains: query.keyword, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.contentTask.count({ where }),
      this.prisma.contentTask.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          account: {
            select: {
              id: true,
              platform: true,
              accountName: true
            }
          },
          _count: {
            select: {
              versions: true,
              calendarItems: true,
              metrics: true,
              reviews: true
            }
          },
          versions: {
            orderBy: { versionNo: 'desc' },
            take: 1,
            select: {
              id: true,
              versionNo: true,
              versionType: true,
              title: true,
              isCurrent: true,
              createdAt: true
            }
          }
        }
      })
    ]);

    return {
      items: items.map(toTaskSummary),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async getById(projectId: string, taskId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedTaskId = this.parseId(taskId, 'task');
    await this.ensureProjectExists(parsedProjectId);

    const task = await this.prisma.contentTask.findFirst({
      where: {
        id: parsedTaskId,
        projectId: parsedProjectId
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            industry: true,
            description: true,
            targetCustomer: true,
            mainProducts: true,
            brandKeywords: true
          }
        },
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        versions: {
          orderBy: { versionNo: 'desc' }
        },
        _count: {
          select: {
            versions: true,
            calendarItems: true,
            metrics: true,
            reviews: true
          }
        }
      }
    });

    if (!task) {
      throw new NotFoundException(`Content task not found: ${taskId}`);
    }

    return toTaskDetail(task);
  }

  async create(projectId: string, dto: CreateContentTaskDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const parsedAccountId = await this.resolveAccountId(parsedProjectId, dto.accountId);

    const task = await this.prisma.contentTask.create({
      data: {
        projectId: parsedProjectId,
        accountId: parsedAccountId,
        platform: dto.platform || null,
        contentType: dto.contentType || null,
        contentGoal: dto.contentGoal || null,
        title: dto.title || null,
        topic: dto.topic || null,
        targetAudience: dto.targetAudience || null,
        requirement: dto.requirement || null,
        status: dto.status ?? 'draft',
        publishStatus: dto.publishStatus ?? 'not_published',
        approvalStatus: dto.approvalStatus ?? 'not_required',
        plannedPublishAt: dto.plannedPublishAt ? this.parseDate(dto.plannedPublishAt, 'plannedPublishAt') : null
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        _count: {
          select: {
            versions: true,
            calendarItems: true,
            metrics: true,
            reviews: true
          }
        },
        versions: {
          orderBy: { versionNo: 'desc' },
          take: 1,
          select: {
            id: true,
            versionNo: true,
            versionType: true,
            title: true,
            isCurrent: true,
            createdAt: true
          }
        }
      }
    });

    return toTaskSummary(task);
  }

  async update(projectId: string, taskId: string, dto: UpdateContentTaskDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedTaskId = this.parseId(taskId, 'task');
    await this.ensureProjectExists(parsedProjectId);
    await this.ensureTaskExists(parsedProjectId, parsedTaskId);
    const parsedAccountId = await this.resolveAccountId(parsedProjectId, dto.accountId);

    const task = await this.prisma.contentTask.update({
      where: { id: parsedTaskId },
      data: {
        ...(dto.accountId !== undefined ? { accountId: parsedAccountId } : {}),
        ...(dto.platform !== undefined ? { platform: dto.platform || null } : {}),
        ...(dto.contentType !== undefined ? { contentType: dto.contentType || null } : {}),
        ...(dto.contentGoal !== undefined ? { contentGoal: dto.contentGoal || null } : {}),
        ...(dto.title !== undefined ? { title: dto.title || null } : {}),
        ...(dto.topic !== undefined ? { topic: dto.topic || null } : {}),
        ...(dto.targetAudience !== undefined ? { targetAudience: dto.targetAudience || null } : {}),
        ...(dto.requirement !== undefined ? { requirement: dto.requirement || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.publishStatus !== undefined ? { publishStatus: dto.publishStatus } : {}),
        ...(dto.approvalStatus !== undefined ? { approvalStatus: dto.approvalStatus } : {}),
        ...(dto.plannedPublishAt !== undefined
          ? { plannedPublishAt: dto.plannedPublishAt ? this.parseDate(dto.plannedPublishAt, 'plannedPublishAt') : null }
          : {})
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        _count: {
          select: {
            versions: true,
            calendarItems: true,
            metrics: true,
            reviews: true
          }
        },
        versions: {
          orderBy: { versionNo: 'desc' },
          take: 1,
          select: {
            id: true,
            versionNo: true,
            versionType: true,
            title: true,
            isCurrent: true,
            createdAt: true
          }
        }
      }
    });

    return toTaskSummary(task);
  }

  async setStatus(projectId: string, taskId: string, dto: ContentTaskStatusDto) {
    return this.update(projectId, taskId, { status: dto.status });
  }

  async listVersions(projectId: string, taskId: string) {
    const task = await this.getTaskOrThrow(projectId, taskId);

    return task.versions.map((version) => ({
      id: version.id.toString(),
      contentTaskId: version.contentTaskId.toString(),
      versionNo: version.versionNo,
      versionType: version.versionType,
      title: version.title,
      body: version.body,
      script: version.script,
      storyboard: version.storyboard,
      imagePrompts: version.imagePrompts,
      videoPrompts: version.videoPrompts,
      hashtags: version.hashtags,
      cta: version.cta,
      aiRawOutput: version.aiRawOutput,
      humanEditedOutput: version.humanEditedOutput,
      isCurrent: version.isCurrent,
      createdBy: version.createdBy?.toString() ?? null,
      createdAt: version.createdAt.toISOString()
    }));
  }

  async activateVersion(projectId: string, taskId: string, versionId: string) {
    const task = await this.getTaskOrThrow(projectId, taskId);
    const parsedVersionId = this.parseId(versionId, 'version');

    const version = await this.prisma.contentVersion.findFirst({
      where: {
        id: parsedVersionId,
        contentTaskId: task.id
      },
      select: {
        id: true,
        contentTaskId: true,
        versionNo: true,
        versionType: true,
        title: true,
        body: true,
        script: true,
        storyboard: true,
        imagePrompts: true,
        videoPrompts: true,
        hashtags: true,
        cta: true,
        aiRawOutput: true,
        humanEditedOutput: true,
        isCurrent: true,
        createdBy: true,
        createdAt: true
      }
    });

    if (!version) {
      throw new NotFoundException(`Content version not found: ${versionId}`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.contentVersion.updateMany({
        where: {
          contentTaskId: task.id
        },
        data: {
          isCurrent: false
        }
      });

      await tx.contentVersion.update({
        where: { id: parsedVersionId },
        data: {
          isCurrent: true
        }
      });

      await tx.contentTask.update({
        where: { id: task.id },
        data: {
          status: 'editing'
        }
      });
    });

    const refreshedTask = await this.getTaskOrThrow(projectId, taskId);

    return {
      task: toTaskDetail(refreshedTask),
      version: {
        id: version.id.toString(),
        contentTaskId: version.contentTaskId.toString(),
        versionNo: version.versionNo,
        versionType: version.versionType,
        title: version.title,
        body: version.body,
        script: version.script,
        storyboard: version.storyboard,
        imagePrompts: version.imagePrompts,
        videoPrompts: version.videoPrompts,
        hashtags: version.hashtags,
        cta: version.cta,
        aiRawOutput: version.aiRawOutput,
        humanEditedOutput: version.humanEditedOutput,
        isCurrent: true,
        createdBy: version.createdBy?.toString() ?? null,
        createdAt: version.createdAt.toISOString()
      }
    };
  }

  async generate(projectId: string, taskId: string, dto: GenerateContentDto) {
    const task = await this.getTaskOrThrow(projectId, taskId);
    const project = await this.prisma.project.findUnique({
      where: { id: task.projectId },
      include: {
        brandProfile: true
      }
    });

    if (!project) {
      throw new NotFoundException(`Project not found: ${projectId}`);
    }

    const account = task.accountId
      ? await this.prisma.socialAccount.findFirst({
          where: {
            id: task.accountId,
            projectId: task.projectId
          },
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        })
      : null;
    const aiResponse = await this.aiGatewayService.generate({
      requestId: randomUUID(),
      projectId: task.projectId.toString(),
      accountId: task.accountId?.toString(),
      contentTaskId: task.id.toString(),
      taskType: dto.taskType ?? 'content_plan',
      promptTemplateCode: dto.promptTemplateCode ?? `${dto.taskType ?? 'content_plan'}_v1`,
      input: {
        userPrompt: this.buildUserPrompt({
          project,
          task,
          account,
          extraInstructions: dto.extraInstructions
        }),
        context: {
          project: this.serializeProject(project),
          task: this.serializeTask(task),
          account: account
            ? {
                id: account.id.toString(),
                platform: account.platform,
                accountName: account.accountName
              }
            : null
        }
      },
      options: {
        model: dto.modelName,
        temperature: dto.temperature,
        requireJson: dto.requireJson ?? false
      }
    } satisfies AIRequest);

    const generatedContent = this.buildGeneratedContent({
      project,
      task,
      account,
      aiResponse,
      extraInstructions: dto.extraInstructions
    });

    const nextVersionNo = await this.getNextVersionNo(task.id);

    const version = await this.prisma.$transaction(async (tx) => {
      await tx.contentVersion.updateMany({
        where: {
          contentTaskId: task.id,
          isCurrent: true
        },
        data: {
          isCurrent: false
        }
      });

      const created = await tx.contentVersion.create({
        data: {
          contentTaskId: task.id,
          versionNo: nextVersionNo,
          versionType: aiResponse.status === 'success' ? 'ai_generated' : 'fallback_generated',
          title: generatedContent.title,
          body: generatedContent.body,
          script: generatedContent.script,
          storyboard:
            generatedContent.storyboard === null
              ? Prisma.DbNull
              : (generatedContent.storyboard as Prisma.InputJsonValue),
          imagePrompts: generatedContent.imagePrompts,
          videoPrompts: generatedContent.videoPrompts,
          hashtags: generatedContent.hashtags,
          cta: generatedContent.cta,
          aiRawOutput: (aiResponse.output.json ?? { text: aiResponse.output.text ?? '' }) as Prisma.InputJsonValue,
          humanEditedOutput: Prisma.DbNull,
          isCurrent: true
        }
      });

      await tx.contentTask.update({
        where: { id: task.id },
        data: {
          status: aiResponse.status === 'success' ? 'generated' : 'editing',
          publishStatus: 'not_published'
        }
      });

      return created;
    });

    const refreshedTask = await this.getTaskOrThrow(projectId, taskId);

    return {
      task: toTaskDetail(refreshedTask),
      version: {
        id: version.id.toString(),
        contentTaskId: version.contentTaskId.toString(),
        versionNo: version.versionNo,
        versionType: version.versionType,
        title: version.title,
        body: version.body,
        script: version.script,
        storyboard: version.storyboard,
        imagePrompts: version.imagePrompts,
        videoPrompts: version.videoPrompts,
        hashtags: version.hashtags,
        cta: version.cta,
        aiRawOutput: version.aiRawOutput,
        humanEditedOutput: version.humanEditedOutput,
        isCurrent: version.isCurrent,
        createdBy: version.createdBy?.toString() ?? null,
        createdAt: version.createdAt.toISOString()
      },
      aiResponse,
      generationMode: aiResponse.status === 'success' ? 'ai' : 'fallback'
    };
  }

  private async getTaskOrThrow(projectId: string, taskId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedTaskId = this.parseId(taskId, 'task');
    await this.ensureProjectExists(parsedProjectId);

    const task = await this.prisma.contentTask.findFirst({
      where: {
        id: parsedTaskId,
        projectId: parsedProjectId
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            industry: true,
            description: true,
            targetCustomer: true,
            mainProducts: true,
            brandKeywords: true
          }
        },
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        versions: {
          orderBy: { versionNo: 'desc' }
        },
        _count: {
          select: {
            versions: true,
            calendarItems: true,
            metrics: true,
            reviews: true
          }
        }
      }
    });

    if (!task) {
      throw new NotFoundException(`Content task not found: ${taskId}`);
    }

    return task;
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

  private async ensureTaskExists(projectId: bigint, taskId: bigint) {
    const exists = await this.prisma.contentTask.findFirst({
      where: {
        id: taskId,
        projectId
      },
      select: { id: true }
    });

    if (!exists) {
      throw new NotFoundException(`Content task not found: ${taskId.toString()}`);
    }
  }

  private async resolveAccountId(projectId: bigint, accountId?: string) {
    if (!accountId) {
      return null;
    }

    const parsedAccountId = this.parseId(accountId, 'account');
    const account = await this.prisma.socialAccount.findFirst({
      where: {
        id: parsedAccountId,
        projectId
      },
      select: { id: true }
    });

    if (!account) {
      throw new NotFoundException(`Account not found: ${accountId}`);
    }

    return parsedAccountId;
  }

  private parseId(value: string, label: string) {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(`Invalid ${label} id: ${value}`);
    }
  }

  private parseDate(value: string, label: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid ${label}: ${value}`);
    }
    return date;
  }

  private buildUserPrompt(input: {
    project: Prisma.ProjectGetPayload<{
      include: {
        brandProfile: true;
      };
    }>;
    task: ContentTaskDetailRow;
    account: Prisma.SocialAccountGetPayload<{
      select: {
        id: true;
        platform: true;
        accountName: true;
      };
    }> | null;
    extraInstructions?: string;
  }) {
      const { project, task, account, extraInstructions } = input;
    return [
      `请基于以下项目上下文，生成一份可直接用于内容生产的初稿。`,
      `项目名称：${project.name}`,
      `行业：${project.industry ?? '未填写'}`,
      `项目简介：${project.description ?? '未填写'}`,
      `目标客户：${project.targetCustomer ?? '未填写'}`,
      `主推产品：${project.mainProducts ?? '未填写'}`,
      `品牌关键词：${project.brandKeywords ?? '未填写'}`,
      `品牌画像：${project.brandProfile ? JSON.stringify(this.serializeBrandProfile(project.brandProfile), null, 2) : '未填写'}`,
      `任务标题：${task.title ?? '未填写'}`,
      `平台：${task.platform ?? '未填写'}`,
      `内容类型：${task.contentType ?? '未填写'}`,
      `内容目标：${task.contentGoal ?? '未填写'}`,
      `主题：${task.topic ?? '未填写'}`,
      `目标受众：${task.targetAudience ?? '未填写'}`,
      `要求：${task.requirement ?? '未填写'}`,
      `关联账号：${account ? `${account.platform} / ${account.accountName}` : '未关联'}`,
      extraInstructions ? `额外要求：${extraInstructions}` : ''
    ]
      .filter(Boolean)
      .join('\n');
  }

  private serializeProject(
    project: Prisma.ProjectGetPayload<{
      include: {
        brandProfile: true;
      };
    }>
  ) {
    return {
      id: project.id.toString(),
      name: project.name,
      industry: project.industry,
      description: project.description,
      targetCustomer: project.targetCustomer,
      mainProducts: project.mainProducts,
      brandKeywords: project.brandKeywords,
      brandProfile: project.brandProfile ? this.serializeBrandProfile(project.brandProfile) : null
    };
  }

  private serializeBrandProfile(
    brandProfile: Prisma.BrandProfileGetPayload<{
      select: {
        id: true;
        projectId: true;
        brandName: true;
        brandStory: true;
        coreSellingPoints: true;
        targetAudience: true;
        priceRange: true;
        conversionPath: true;
        commonQuestions: true;
        competitorInfo: true;
        contentConstraints: true;
        toneStyle: true;
        visualStyle: true;
        extra: true;
        createdAt: true;
        updatedAt: true;
      };
    }>
  ) {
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

  private serializeTask(task: ContentTaskDetailRow) {
    return {
      id: task.id.toString(),
      title: task.title,
      platform: task.platform,
      contentType: task.contentType,
      contentGoal: task.contentGoal,
      topic: task.topic,
      targetAudience: task.targetAudience,
      requirement: task.requirement,
      status: task.status,
      publishStatus: task.publishStatus,
      approvalStatus: task.approvalStatus,
      plannedPublishAt: task.plannedPublishAt?.toISOString() ?? null
    };
  }

  private buildGeneratedContent(input: {
    project: Prisma.ProjectGetPayload<{
      include: {
        brandProfile: true;
      };
    }>;
    task: ContentTaskDetailRow;
    account: Prisma.SocialAccountGetPayload<{
      select: {
        id: true;
        platform: true;
        accountName: true;
      };
    }> | null;
    aiResponse: Awaited<ReturnType<AiGatewayService['generate']>>;
    extraInstructions?: string;
  }) {
    const { project, task, account, aiResponse, extraInstructions } = input;
    const fallbackBase = `${project.name} · ${task.title ?? task.topic ?? '内容任务'}`;
    const text = aiResponse.output.text?.trim();
    const json = aiResponse.output.json as Record<string, unknown> | undefined;

    return {
      title: (typeof json?.title === 'string' && json.title) || task.title || fallbackBase,
      body:
        (typeof json?.body === 'string' && json.body) ||
        text ||
        [
          `项目：${project.name}`,
          `平台：${task.platform ?? '未填写'}`,
          `内容类型：${task.contentType ?? '未填写'}`,
          `内容目标：${task.contentGoal ?? '未填写'}`,
          `主题：${task.topic ?? '未填写'}`,
          `目标受众：${task.targetAudience ?? '未填写'}`,
          `要求：${task.requirement ?? '未填写'}`,
          `账号：${account ? `${account.platform} / ${account.accountName}` : '未关联'}`,
          extraInstructions ? `额外要求：${extraInstructions}` : ''
        ]
          .filter(Boolean)
          .join('\n'),
      script: (typeof json?.script === 'string' && json.script) || null,
      storyboard: json?.storyboard ?? null,
      imagePrompts: Array.isArray(json?.imagePrompts) ? (json.imagePrompts as string[]) : [],
      videoPrompts: Array.isArray(json?.videoPrompts) ? (json.videoPrompts as string[]) : [],
      hashtags: Array.isArray(json?.hashtags)
        ? (json.hashtags as string[])
        : [project.brandKeywords, task.platform, task.contentType].filter(Boolean) as string[],
      cta: (typeof json?.cta === 'string' && json.cta) || '欢迎进一步了解',
    };
  }

  private async getNextVersionNo(contentTaskId: bigint) {
    const latest = await this.prisma.contentVersion.findFirst({
      where: { contentTaskId },
      orderBy: { versionNo: 'desc' },
      select: { versionNo: true }
    });

    return (latest?.versionNo ?? 0) + 1;
  }
}

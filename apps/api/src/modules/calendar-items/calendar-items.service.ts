import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CalendarItemQueryDto } from './dto/calendar-item-query.dto';
import { CreateCalendarItemDto } from './dto/create-calendar-item.dto';
import { UpdateCalendarItemDto } from './dto/update-calendar-item.dto';

type CalendarRow = Prisma.CalendarItemGetPayload<{
  include: {
    account: {
      select: {
        id: true;
        platform: true;
        accountName: true;
      };
    };
    contentTask: {
      select: {
        id: true;
        title: true;
        status: true;
      };
    };
  };
}>;

function toCalendarResponse(item: CalendarRow) {
  return {
    id: item.id.toString(),
    projectId: item.projectId.toString(),
    accountId: item.accountId?.toString() ?? null,
    contentTaskId: item.contentTaskId?.toString() ?? null,
    platform: item.platform,
    plannedDate: formatDateOnly(item.plannedDate),
    plannedTime: item.plannedTime ? formatTimeOnly(item.plannedTime) : null,
    status: item.status,
    note: item.note,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    account: item.account
      ? {
          id: item.account.id.toString(),
          platform: item.account.platform,
          accountName: item.account.accountName
        }
      : null,
    contentTask: item.contentTask
      ? {
          id: item.contentTask.id.toString(),
          title: item.contentTask.title,
          status: item.contentTask.status
        }
      : null
  };
}

@Injectable()
export class CalendarItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async listByProjectId(projectId: string, query: CalendarItemQueryDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const accountId = query.accountId ? this.parseId(query.accountId, 'account') : undefined;
    const contentTaskId = query.contentTaskId ? this.parseId(query.contentTaskId, 'content task') : undefined;

    const where: Prisma.CalendarItemWhereInput = {
      projectId: parsedProjectId,
      ...(accountId ? { accountId } : {}),
      ...(contentTaskId ? { contentTaskId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.keyword
        ? {
            OR: [
              { platform: { contains: query.keyword, mode: 'insensitive' } },
              { note: { contains: query.keyword, mode: 'insensitive' } },
              {
                contentTask: {
                  is: {
                    title: { contains: query.keyword, mode: 'insensitive' }
                  }
                }
              }
            ]
          }
        : {})
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.calendarItem.count({ where }),
      this.prisma.calendarItem.findMany({
        where,
        orderBy: [{ plannedDate: 'asc' }, { plannedTime: 'asc' }, { updatedAt: 'desc' }],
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
          contentTask: {
            select: {
              id: true,
              title: true,
              status: true
            }
          }
        }
      })
    ]);

    return {
      items: items.map(toCalendarResponse),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async getById(projectId: string, itemId: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedItemId = this.parseId(itemId, 'calendar item');
    await this.ensureProjectExists(parsedProjectId);

    const item = await this.prisma.calendarItem.findFirst({
      where: {
        id: parsedItemId,
        projectId: parsedProjectId
      },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        contentTask: {
          select: {
            id: true,
            title: true,
            status: true
          }
        }
      }
    });

    if (!item) {
      throw new NotFoundException(`Calendar item not found: ${itemId}`);
    }

    return toCalendarResponse(item);
  }

  async create(projectId: string, dto: CreateCalendarItemDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    await this.ensureProjectExists(parsedProjectId);

    const accountId = await this.resolveAccountId(parsedProjectId, dto.accountId);
    const contentTaskId = await this.resolveContentTaskId(parsedProjectId, dto.contentTaskId);
    const plannedDate = this.parseDate(dto.plannedDate, 'plannedDate');
    const plannedTime = dto.plannedTime ? this.parseTime(dto.plannedTime, 'plannedTime') : null;

    const item = await this.prisma.$transaction(async (tx) => {
      const created = await tx.calendarItem.create({
        data: {
          projectId: parsedProjectId,
          accountId,
          contentTaskId,
          platform: dto.platform || null,
          plannedDate,
          plannedTime,
          status: dto.status ?? 'planned',
          note: dto.note || null
        },
        include: {
          account: {
            select: {
              id: true,
              platform: true,
              accountName: true
            }
          },
          contentTask: {
            select: {
              id: true,
              title: true,
              status: true
            }
          }
        }
      });

      if (contentTaskId) {
        await tx.contentTask.update({
          where: { id: contentTaskId },
          data: {
            plannedPublishAt: this.combineDateTime(dto.plannedDate, dto.plannedTime)
          }
        });
      }

      return created;
    });

    return toCalendarResponse(item);
  }

  async update(projectId: string, itemId: string, dto: UpdateCalendarItemDto) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedItemId = this.parseId(itemId, 'calendar item');
    await this.ensureProjectExists(parsedProjectId);
    const existing = await this.getCalendarItemOrThrow(parsedProjectId, parsedItemId);

    const accountId = dto.accountId !== undefined ? await this.resolveAccountId(parsedProjectId, dto.accountId) : existing.accountId;
    const contentTaskId =
      dto.contentTaskId !== undefined ? await this.resolveContentTaskId(parsedProjectId, dto.contentTaskId) : existing.contentTaskId;
    const plannedDate = dto.plannedDate ? this.parseDate(dto.plannedDate, 'plannedDate') : existing.plannedDate;
    const plannedTime = dto.plannedTime !== undefined ? (dto.plannedTime ? this.parseTime(dto.plannedTime, 'plannedTime') : null) : existing.plannedTime;

    const item = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.calendarItem.update({
        where: { id: parsedItemId },
        data: {
          ...(dto.accountId !== undefined ? { accountId } : {}),
          ...(dto.contentTaskId !== undefined ? { contentTaskId } : {}),
          ...(dto.platform !== undefined ? { platform: dto.platform || null } : {}),
          ...(dto.plannedDate !== undefined ? { plannedDate } : {}),
          ...(dto.plannedTime !== undefined ? { plannedTime } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.note !== undefined ? { note: dto.note || null } : {})
        },
        include: {
          account: {
            select: {
              id: true,
              platform: true,
              accountName: true
            }
          },
          contentTask: {
            select: {
              id: true,
              title: true,
              status: true
            }
          }
        }
      });

      if (contentTaskId) {
        await tx.contentTask.update({
          where: { id: contentTaskId },
          data: {
            plannedPublishAt: this.combineDateTime(
              dto.plannedDate ?? formatDateOnly(existing.plannedDate),
              dto.plannedTime !== undefined ? dto.plannedTime : existing.plannedTime ? formatTimeOnly(existing.plannedTime) : undefined
            )
          }
        });
      }

      return updated;
    });

    return toCalendarResponse(item);
  }

  async setStatus(projectId: string, itemId: string, status: string) {
    const parsedProjectId = this.parseId(projectId, 'project');
    const parsedItemId = this.parseId(itemId, 'calendar item');
    await this.ensureProjectExists(parsedProjectId);
    await this.getCalendarItemOrThrow(parsedProjectId, parsedItemId);

    const item = await this.prisma.calendarItem.update({
      where: { id: parsedItemId },
      data: { status },
      include: {
        account: {
          select: {
            id: true,
            platform: true,
            accountName: true
          }
        },
        contentTask: {
          select: {
            id: true,
            title: true,
            status: true
          }
        }
      }
    });

    return toCalendarResponse(item);
  }

  private async getCalendarItemOrThrow(projectId: bigint, itemId: bigint) {
    const item = await this.prisma.calendarItem.findFirst({
      where: { id: itemId, projectId },
      select: { id: true, plannedDate: true, plannedTime: true, accountId: true, contentTaskId: true }
    });

    if (!item) {
      throw new NotFoundException(`Calendar item not found: ${itemId.toString()}`);
    }

    return item;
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

  private async resolveAccountId(projectId: bigint, accountId?: string) {
    if (!accountId) return null;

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

  private async resolveContentTaskId(projectId: bigint, contentTaskId?: string) {
    if (!contentTaskId) return null;

    const parsedContentTaskId = this.parseId(contentTaskId, 'content task');
    const task = await this.prisma.contentTask.findFirst({
      where: {
        id: parsedContentTaskId,
        projectId
      },
      select: { id: true }
    });

    if (!task) {
      throw new NotFoundException(`Content task not found: ${contentTaskId}`);
    }

    return parsedContentTaskId;
  }

  private parseId(value: string, label: string) {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(`Invalid ${label} id: ${value}`);
    }
  }

  private parseDate(value: string, label: string) {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid ${label}: ${value}`);
    }
    return date;
  }

  private parseTime(value: string, label: string) {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    if (!match) {
      throw new BadRequestException(`Invalid ${label}: ${value}`);
    }

    const date = new Date('1970-01-01T00:00:00');
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return date;
  }

  private combineDateTime(dateValue: string, timeValue?: string) {
    if (!timeValue) {
      return new Date(`${dateValue}T00:00:00`);
    }
    return new Date(`${dateValue}T${timeValue}:00`);
  }
}

function formatDateOnly(value: Date) {
  return value.toISOString().slice(0, 10);
}

function formatTimeOnly(value: Date) {
  return value.toISOString().slice(11, 16);
}

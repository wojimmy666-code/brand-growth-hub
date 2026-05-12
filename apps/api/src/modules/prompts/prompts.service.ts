import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PromptsService {
  constructor(private readonly prisma: PrismaService) {}

  async listActive() {
    const templates = await this.prisma.promptTemplate.findMany({
      where: { status: 'active' },
      orderBy: { id: 'asc' }
    });

    return templates.map((template) => ({
      id: template.id.toString(),
      code: template.code,
      name: template.name,
      taskType: template.taskType,
      version: template.version,
      status: template.status
    }));
  }

  async getActiveByCode(code: string) {
    const template = await this.prisma.promptTemplate.findFirst({
      where: {
        code,
        status: 'active'
      }
    });

    if (!template) {
      throw new NotFoundException(`Prompt 模板不存在：${code}`);
    }

    return template;
  }

  render(template: string, variables: Record<string, unknown>) {
    return Object.entries(variables).reduce((result, [key, value]) => {
      return result.replaceAll(`{{${key}}}`, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    }, template);
  }
}

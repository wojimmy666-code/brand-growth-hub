import { Injectable } from '@nestjs/common';
import type { AIRequest, AIResponse } from '@bgh/shared';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { PromptsService } from '../prompts/prompts.service';
import { OpenAICompatibleAdapter } from './openai-compatible.adapter';

@Injectable()
export class AiGatewayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promptsService: PromptsService,
    private readonly adapter: OpenAICompatibleAdapter
  ) {}

  async generate(input: AIRequest): Promise<AIResponse> {
    const request: AIRequest = {
      ...input,
      requestId: input.requestId || randomUUID()
    };
    const startedAt = Date.now();
    const templateCode = request.promptTemplateCode ?? `${request.taskType}_v1`;
    const template = await this.promptsService.getActiveByCode(templateCode);
    const renderedPrompt = this.promptsService.render(template.userPromptTemplate, {
      context: request.input.context ?? {},
      userPrompt: request.input.userPrompt
    });
    const response = await this.adapter.invoke(request, renderedPrompt);
    const latencyMs = Date.now() - startedAt;

    await this.prisma.aiCallLog.create({
      data: {
        requestId: request.requestId,
        projectId: request.projectId ? BigInt(request.projectId) : undefined,
        accountId: request.accountId ? BigInt(request.accountId) : undefined,
        contentTaskId: request.contentTaskId ? BigInt(request.contentTaskId) : undefined,
        userId: request.userId ? BigInt(request.userId) : undefined,
        taskType: request.taskType,
        promptTemplateId: template.id,
        provider: response.model?.provider ?? this.adapter.provider,
        modelName: response.model?.modelName ?? request.options?.model,
        inputTokens: response.usage?.inputTokens ?? 0,
        outputTokens: response.usage?.outputTokens ?? 0,
        totalTokens: response.usage?.totalTokens ?? 0,
        estimatedCost: response.cost?.estimatedCost ?? 0,
        actualCost: response.cost?.actualCost ?? 0,
        currency: response.cost?.currency ?? 'CNY',
        status: response.status,
        errorCode: response.error?.code,
        errorMessage: response.error?.message,
        latencyMs
      }
    });

    return response;
  }
}

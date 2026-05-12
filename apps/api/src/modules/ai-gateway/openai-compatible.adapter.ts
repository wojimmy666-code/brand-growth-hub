import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AIRequest, AIResponse } from '@bgh/shared';
import { ModelAdapter } from './model-adapter';

type OpenAICompatibleResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  model?: string;
};

@Injectable()
export class OpenAICompatibleAdapter implements ModelAdapter {
  provider = 'openai_compatible';

  constructor(private readonly configService: ConfigService) {}

  async invoke(request: AIRequest, prompt: string): Promise<AIResponse> {
    const apiKey = this.configService.get<string>('AI_API_KEY');
    const baseUrl = this.configService.get<string>('AI_API_BASE_URL');
    const model = request.options?.model ?? this.configService.get<string>('AI_DEFAULT_MODEL') ?? 'unknown-model';

    if (!apiKey || !baseUrl || apiKey === 'your-api-key') {
      return {
        requestId: request.requestId,
        status: 'failed',
        output: {
          text: ''
        },
        model: {
          provider: this.provider,
          modelName: model
        },
        error: {
          code: 'AI_CONFIG_MISSING',
          message: 'AI_API_KEY 或 AI_API_BASE_URL 尚未配置'
        }
      };
    }

    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        temperature: request.options?.temperature ?? 0.7,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        response_format: request.options?.requireJson ? { type: 'json_object' } : undefined
      })
    });

    if (!response.ok) {
      return {
        requestId: request.requestId,
        status: 'failed',
        output: {
          text: ''
        },
        model: {
          provider: this.provider,
          modelName: model
        },
        error: {
          code: 'AI_PROVIDER_ERROR',
          message: await response.text()
        }
      };
    }

    const payload = (await response.json()) as OpenAICompatibleResponse;
    const text = payload.choices?.[0]?.message?.content ?? '';

    return {
      requestId: request.requestId,
      status: 'success',
      output: {
        text,
        json: request.options?.requireJson ? safeJsonParse(text) : undefined
      },
      usage: {
        inputTokens: payload.usage?.prompt_tokens,
        outputTokens: payload.usage?.completion_tokens,
        totalTokens: payload.usage?.total_tokens
      },
      model: {
        provider: this.provider,
        modelName: payload.model ?? model
      },
      cost: {
        estimatedCost: 0,
        actualCost: 0,
        currency: 'CNY'
      }
    };
  }
}

function safeJsonParse(text: string) {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

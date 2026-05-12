import type { AIRequest, AIResponse } from '@bgh/shared';

export interface ModelAdapter {
  provider: string;
  invoke(request: AIRequest, prompt: string): Promise<AIResponse>;
}

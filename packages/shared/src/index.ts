export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId?: string;
    pagination?: {
      page: number;
      pageSize: number;
      total: number;
    };
  };
};

export type ContentTaskStatus =
  | 'draft'
  | 'planning'
  | 'generated'
  | 'editing'
  | 'ready'
  | 'published'
  | 'reviewed'
  | 'archived';

export type PublishStatus = 'not_published' | 'scheduled' | 'published' | 'failed';

export type ApprovalStatus = 'not_required' | 'pending' | 'approved' | 'rejected';

export type AiTaskType =
  | 'content_plan'
  | 'xiaohongshu_copy'
  | 'douyin_script'
  | 'video_storyboard'
  | 'image_prompt'
  | 'video_prompt'
  | 'content_review';

export type AIRequest = {
  requestId: string;
  projectId: string;
  accountId?: string;
  contentTaskId?: string;
  userId?: string;
  taskType: AiTaskType;
  promptTemplateCode?: string;
  input: {
    userPrompt: string;
    context?: Record<string, unknown>;
  };
  options?: {
    provider?: string;
    model?: string;
    temperature?: number;
    requireJson?: boolean;
  };
};

export type AIResponse = {
  requestId: string;
  status: 'success' | 'failed';
  output: {
    text?: string;
    json?: unknown;
  };
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
  model?: {
    provider: string;
    modelName: string;
  };
  cost?: {
    estimatedCost?: number;
    actualCost?: number;
    currency?: string;
  };
  error?: {
    code: string;
    message: string;
  };
};

export const MVP_AI_TASK_TYPES: AiTaskType[] = [
  'content_plan',
  'xiaohongshu_copy',
  'douyin_script',
  'video_storyboard',
  'image_prompt',
  'video_prompt',
  'content_review'
];

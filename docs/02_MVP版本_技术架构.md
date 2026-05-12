# AI 营销平台 MVP 版本技术架构说明

> 项目名称：AI 品牌增长操作系统 / AI 营销内容生产平台  
> 文档类型：MVP 技术架构说明  
> 版本：v0.1  
> 目标：用于后续 AI 理解架构、生成代码、拆分模块  
> 当前阶段：MVP，不实现多用户权限管理和成本管理，但预留接口和数据字段

---

## 1. MVP 技术目标

MVP 的技术目标是：

```text
1. 快速搭建可运行的 AI 营销平台
2. 跑通多项目内容生产闭环
3. 建立低耦合 AI 调用架构
4. 让后续扩展多用户、成本控制、Agent 工作流时不需要推翻重构
```

重点不是一开始做复杂微服务，而是：

```text
模块化单体
清晰边界
AI Gateway 统一入口
Prompt 模板化
项目数据隔离
文件存储抽象
成本与权限预留字段
```

---

## 2. MVP 推荐技术栈

### 2.1 前端

```text
Next.js
React
TypeScript
Tailwind CSS
shadcn/ui
TanStack Query
Zustand
React Hook Form
Zod
Recharts / ECharts
```

### 2.2 后端

```text
NestJS
TypeScript
Prisma
PostgreSQL
JWT
```

### 2.3 AI Worker

MVP 可选两种方式：

```text
方案 A：AI 调用全部先放在 NestJS AI Gateway 中
方案 B：保留 Python Worker，但 MVP 只实现少量任务
```

建议 MVP：

```text
先用 NestJS 实现 AI Gateway
预留 Python Worker 接口
复杂图片 / 视频 / 数据分析后期再交给 Python Worker
```

### 2.4 数据库

```text
PostgreSQL
```

原因：

```text
1. 适合项目、账号、内容、成本、日志等关系型数据
2. 支持 JSONB，适合存 Agent 配置、Prompt 输出、AI 原始结果
3. 后续可扩展 pgvector
```

### 2.5 缓存与队列

MVP 推荐：

```text
Redis
BullMQ
```

MVP 可先不用复杂 RabbitMQ。

### 2.6 文件存储

```text
开发环境：本地文件 / MinIO
生产环境：阿里云 OSS 或 AWS S3
```

必须通过统一 StorageService 调用，不能散落在业务代码中。

### 2.7 部署

MVP 推荐：

```text
Docker Compose
Nginx
PostgreSQL
Redis
API Server
Frontend
```

生产初期可部署在：

```text
阿里云 ECS
阿里云 RDS PostgreSQL
阿里云 Redis
阿里云 OSS
```

---

## 3. MVP 总体架构

```text
用户浏览器
    ↓
Next.js 前端
    ↓
NestJS API 服务
    ↓
------------------------------------------------
| Auth Module                  |
| Project Module               |
| Brand Profile Module         |
| Account Module               |
| Asset Module                 |
| Content Task Module          |
| Prompt Template Module       |
| AI Gateway Module            |
| Calendar Module              |
| Metric Module                |
| Review Module                |
------------------------------------------------
    ↓
PostgreSQL
Redis / BullMQ
OSS / S3 / Local Storage
    ↓
外部 AI 大模型 API
```

---

## 4. MVP 代码结构建议

### 4.1 项目目录结构

```text
ai-marketing-platform/
  apps/
    web/                         # Next.js 前端
    api/                         # NestJS 后端
  packages/
    shared/                      # 共享类型、常量、DTO
  docker-compose.yml
  README.md
```

### 4.2 前端目录结构

```text
apps/web/
  src/
    app/
      login/
      dashboard/
      projects/
      projects/[id]/
      content/
      content/[id]/
      calendar/
      assets/
      prompts/
      settings/
    components/
      layout/
      dashboard/
      project/
      content/
      calendar/
      ai/
      ui/
    lib/
      api.ts
      auth.ts
      types.ts
      utils.ts
    store/
      useProjectStore.ts
      useAuthStore.ts
```

### 4.3 后端目录结构

```text
apps/api/
  src/
    main.ts
    app.module.ts

    common/
      decorators/
      guards/
      filters/
      interceptors/
      utils/

    modules/
      auth/
      projects/
      brand-profiles/
      accounts/
      assets/
      content-tasks/
      content-versions/
      prompts/
      ai-gateway/
      calendar/
      metrics/
      reviews/
      storage/

    prisma/
      prisma.service.ts
```

---

## 5. MVP 模块划分

---

# 5.1 Auth Module

## MVP 功能

```text
管理员登录
JWT 签发
获取当前用户
退出登录
```

## 暂不实现

```text
多用户
角色权限
项目权限
```

## 预留

```text
User 表
Role 表可后置
created_by 字段
JwtAuthGuard
PermissionGuard 空实现或简单通过
```

---

# 5.2 Project Module

## 功能

```text
项目 CRUD
项目状态管理
项目列表筛选
```

## 关键原则

所有业务数据必须关联：

```text
project_id
```

---

# 5.3 Brand Profile Module

## 功能

```text
管理项目的品牌资料
管理项目的产品服务资料
管理项目目标客户
管理内容禁忌和品牌语气
```

## 数据存储

建议使用：

```text
常用字段独立列
扩展内容放 JSONB
```

---

# 5.4 Account Module

## 功能

```text
管理项目下的平台账号资料
设置账号定位、内容风格、目标人群
```

MVP 不做平台 OAuth 授权。

---

# 5.5 Asset Module

## 功能

```text
文件上传
文件元数据保存
素材标签管理
素材描述管理
```

## 技术

```text
Multer / Stream Upload
StorageService
OSSAdapter / S3Adapter / LocalAdapter
```

---

# 5.6 Content Task Module

## 功能

```text
内容任务 CRUD
任务状态流转
AI 生成内容
内容版本管理
计划发布时间
发布状态
```

---

# 5.7 Prompt Template Module

## 功能

```text
Prompt 模板 CRUD
Prompt 版本管理
按 task_type 获取模板
变量渲染
```

MVP 可以先内置基础模板，但表结构必须存在。

---

# 5.8 AI Gateway Module

## 功能

```text
统一 AI 请求入口
加载 Prompt 模板
拼接项目上下文
调用模型 Adapter
解析返回结果
写入 ai_call_log
返回标准 AIResponse
```

MVP 必须实现该模块。

---

# 5.9 Calendar Module

## 功能

```text
内容日历 CRUD
按周查询
按月查询
按项目筛选
按平台筛选
```

---

# 5.10 Metric Module

## 功能

```text
手动录入内容数据
查询内容数据
更新数据
```

---

# 5.11 Review Module

## 功能

```text
调用 AI 分析内容表现
生成复盘建议
保存复盘结果
```

---

## 6. MVP AI Gateway 设计

### 6.1 设计原则

业务模块不能直接调用模型 API。

错误方式：

```text
ContentService → OpenAI API
```

正确方式：

```text
ContentService → AIGatewayService → ModelAdapter → Model API
```

### 6.2 AIRequest 标准结构

```ts
export interface AIRequest {
  requestId: string;
  projectId: string;
  accountId?: string;
  contentTaskId?: string;
  userId?: string;

  taskType:
    | 'content_plan'
    | 'xiaohongshu_copy'
    | 'douyin_script'
    | 'video_storyboard'
    | 'image_prompt'
    | 'video_prompt'
    | 'content_review';

  promptTemplateCode?: string;

  input: {
    userPrompt: string;
    context?: Record<string, any>;
  };

  options?: {
    provider?: string;
    model?: string;
    temperature?: number;
    requireJson?: boolean;
  };

  metadata?: {
    source?: string;
    workflowId?: string;
  };
}
```

### 6.3 AIResponse 标准结构

```ts
export interface AIResponse {
  requestId: string;
  status: 'success' | 'failed';

  output: {
    text?: string;
    json?: any;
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
}
```

### 6.4 MVP Model Adapter

MVP 先实现：

```text
OpenAICompatibleAdapter
```

该 Adapter 可以兼容：

```text
OpenAI
DeepSeek
通义千问兼容模式
豆包兼容模式
其他 OpenAI-compatible API
```

后续再扩展：

```text
ClaudeAdapter
GeminiAdapter
ImageGenerationAdapter
VideoGenerationAdapter
```

---

## 7. MVP 数据库设计

以下是核心表建议。

---

### 7.1 users

```sql
CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(64) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(128),
  role_code VARCHAR(64) DEFAULT 'admin',
  status VARCHAR(32) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.2 projects

```sql
CREATE TABLE projects (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  industry VARCHAR(64),
  description TEXT,
  target_customer TEXT,
  main_products TEXT,
  brand_keywords TEXT,
  status VARCHAR(32) DEFAULT 'active',
  created_by BIGINT,
  updated_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.3 brand_profiles

```sql
CREATE TABLE brand_profiles (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  brand_name VARCHAR(128),
  brand_story TEXT,
  core_selling_points TEXT,
  target_audience TEXT,
  price_range TEXT,
  conversion_path TEXT,
  common_questions TEXT,
  competitor_info TEXT,
  content_constraints TEXT,
  tone_style TEXT,
  visual_style TEXT,
  extra JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.4 social_accounts

```sql
CREATE TABLE social_accounts (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  platform VARCHAR(64) NOT NULL,
  account_name VARCHAR(128) NOT NULL,
  homepage_url TEXT,
  positioning TEXT,
  target_audience TEXT,
  content_style TEXT,
  conversion_goal TEXT,
  follower_count INT DEFAULT 0,
  extra JSONB,
  status VARCHAR(32) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.5 assets

```sql
CREATE TABLE assets (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  name VARCHAR(255) NOT NULL,
  asset_type VARCHAR(64) NOT NULL,
  file_url TEXT NOT NULL,
  storage_key TEXT,
  mime_type VARCHAR(128),
  file_size BIGINT,
  tags TEXT[],
  description TEXT,
  ai_usable BOOLEAN DEFAULT TRUE,
  created_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.6 content_tasks

```sql
CREATE TABLE content_tasks (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  account_id BIGINT REFERENCES social_accounts(id),

  platform VARCHAR(64),
  content_type VARCHAR(64),
  content_goal VARCHAR(64),

  title VARCHAR(255),
  topic TEXT,
  target_audience TEXT,
  requirement TEXT,

  status VARCHAR(32) DEFAULT 'draft',
  publish_status VARCHAR(32) DEFAULT 'not_published',
  approval_status VARCHAR(32) DEFAULT 'not_required',

  planned_publish_at TIMESTAMP,
  published_at TIMESTAMP,

  score NUMERIC(5,2),
  extra JSONB,

  created_by BIGINT,
  updated_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.7 content_versions

```sql
CREATE TABLE content_versions (
  id BIGSERIAL PRIMARY KEY,
  content_task_id BIGINT NOT NULL REFERENCES content_tasks(id),

  version_no INT NOT NULL,
  version_type VARCHAR(64) DEFAULT 'ai_generated',

  title TEXT,
  body TEXT,
  script TEXT,
  storyboard JSONB,
  image_prompts JSONB,
  video_prompts JSONB,
  hashtags TEXT[],
  cta TEXT,

  ai_raw_output JSONB,
  human_edited_output JSONB,

  is_current BOOLEAN DEFAULT FALSE,

  created_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.8 prompt_templates

```sql
CREATE TABLE prompt_templates (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(128) UNIQUE NOT NULL,
  name VARCHAR(128) NOT NULL,
  task_type VARCHAR(64) NOT NULL,
  version VARCHAR(32) DEFAULT 'v1',
  system_prompt TEXT,
  user_prompt_template TEXT NOT NULL,
  output_schema JSONB,
  variables JSONB,
  status VARCHAR(32) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.9 ai_call_logs

MVP 不启用成本管理，但必须保留该表。

```sql
CREATE TABLE ai_call_logs (
  id BIGSERIAL PRIMARY KEY,
  request_id VARCHAR(128) UNIQUE NOT NULL,

  project_id BIGINT REFERENCES projects(id),
  account_id BIGINT REFERENCES social_accounts(id),
  content_task_id BIGINT REFERENCES content_tasks(id),
  user_id BIGINT,

  task_type VARCHAR(64),
  prompt_template_id BIGINT REFERENCES prompt_templates(id),

  provider VARCHAR(64),
  model_name VARCHAR(128),

  input_tokens INT DEFAULT 0,
  output_tokens INT DEFAULT 0,
  total_tokens INT DEFAULT 0,

  estimated_cost NUMERIC(12,4) DEFAULT 0,
  actual_cost NUMERIC(12,4) DEFAULT 0,
  currency VARCHAR(8) DEFAULT 'CNY',

  status VARCHAR(32),
  error_code VARCHAR(128),
  error_message TEXT,
  latency_ms INT,

  created_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.10 calendar_items

```sql
CREATE TABLE calendar_items (
  id BIGSERIAL PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id),
  account_id BIGINT REFERENCES social_accounts(id),
  content_task_id BIGINT REFERENCES content_tasks(id),
  platform VARCHAR(64),
  planned_date DATE NOT NULL,
  planned_time TIME,
  status VARCHAR(32) DEFAULT 'planned',
  note TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.11 content_metrics

```sql
CREATE TABLE content_metrics (
  id BIGSERIAL PRIMARY KEY,
  content_task_id BIGINT NOT NULL REFERENCES content_tasks(id),

  impressions INT DEFAULT 0,
  views INT DEFAULT 0,
  likes INT DEFAULT 0,
  favorites INT DEFAULT 0,
  comments INT DEFAULT 0,
  shares INT DEFAULT 0,
  private_messages INT DEFAULT 0,
  leads INT DEFAULT 0,
  conversions INT DEFAULT 0,
  revenue NUMERIC(12,2) DEFAULT 0,

  metric_date DATE,
  note TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

### 7.12 content_reviews

```sql
CREATE TABLE content_reviews (
  id BIGSERIAL PRIMARY KEY,
  content_task_id BIGINT NOT NULL REFERENCES content_tasks(id),
  metric_id BIGINT REFERENCES content_metrics(id),

  summary TEXT,
  success_reason TEXT,
  failure_reason TEXT,
  next_suggestions TEXT,
  ai_raw_output JSONB,

  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 8. MVP 接口设计

### 8.1 统一响应格式

```ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
```

---

### 8.2 认证接口

```text
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
```

---

### 8.3 项目接口

```text
GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
```

---

### 8.4 品牌资料接口

```text
GET /api/projects/:projectId/brand-profile
PUT /api/projects/:projectId/brand-profile
```

---

### 8.5 账号接口

```text
GET    /api/projects/:projectId/accounts
POST   /api/projects/:projectId/accounts
GET    /api/accounts/:id
PUT    /api/accounts/:id
DELETE /api/accounts/:id
```

---

### 8.6 素材接口

```text
GET    /api/projects/:projectId/assets
POST   /api/projects/:projectId/assets/upload
GET    /api/assets/:id
PUT    /api/assets/:id
DELETE /api/assets/:id
```

---

### 8.7 内容任务接口

```text
GET    /api/projects/:projectId/content-tasks
POST   /api/projects/:projectId/content-tasks
GET    /api/content-tasks/:id
PUT    /api/content-tasks/:id
DELETE /api/content-tasks/:id
POST   /api/content-tasks/:id/generate
GET    /api/content-tasks/:id/versions
POST   /api/content-tasks/:id/versions
```

---

### 8.8 AI Gateway 接口

```text
POST /api/ai/generate
POST /api/ai/plan-content
POST /api/ai/generate-copy
POST /api/ai/generate-script
POST /api/ai/generate-storyboard
POST /api/ai/generate-prompts
POST /api/ai/review-content
GET  /api/ai/call-logs
```

---

### 8.9 日历接口

```text
GET    /api/calendar
POST   /api/calendar/items
PUT    /api/calendar/items/:id
DELETE /api/calendar/items/:id
```

---

### 8.10 数据接口

```text
GET  /api/content-tasks/:id/metrics
POST /api/content-tasks/:id/metrics
PUT  /api/metrics/:id
POST /api/content-tasks/:id/review
GET  /api/content-tasks/:id/reviews
```

---

## 9. MVP AI Prompt 模板

MVP 至少需要以下模板：

```text
content_plan_v1
xiaohongshu_copy_v1
douyin_script_v1
video_storyboard_v1
image_prompt_v1
video_prompt_v1
content_review_v1
```

### 9.1 Prompt 模板变量

```text
project_info
brand_profile
account_info
target_audience
content_goal
platform
content_type
user_requirement
assets_summary
historical_content_summary
```

### 9.2 输出结构要求

建议所有 AI 输出尽量 JSON 化。

例如短视频脚本：

```json
{
  "title": "string",
  "hook": "string",
  "duration_seconds": 30,
  "script": "string",
  "shots": [
    {
      "shot_no": 1,
      "duration_seconds": 3,
      "visual": "string",
      "voiceover": "string",
      "subtitle": "string"
    }
  ],
  "cta": "string",
  "risk_notes": ["string"]
}
```

---

## 10. MVP 任务队列设计

MVP 可先同步执行文本生成。

但建议预留队列：

```text
ai-generation-queue
content-review-queue
asset-processing-queue
```

后续图片 / 视频任务必须异步化。

### 10.1 BullMQ Job 结构

```ts
interface AiGenerationJob {
  jobId: string;
  projectId: number;
  contentTaskId?: number;
  taskType: string;
  promptTemplateCode: string;
  input: Record<string, any>;
  requestedBy?: number;
}
```

---

## 11. MVP 文件存储设计

### 11.1 StorageService 接口

```ts
interface StorageService {
  upload(file: FileInput): Promise<StorageFile>;
  delete(storageKey: string): Promise<void>;
  getSignedUrl(storageKey: string): Promise<string>;
}
```

### 11.2 Adapter

```text
LocalStorageAdapter
OssStorageAdapter
S3StorageAdapter
```

MVP 开发阶段可使用 LocalStorageAdapter。

---

## 12. MVP 前端页面结构

使用方案二“浅色高级 SaaS”作为主界面。

### 12.1 页面路由

```text
/login
/dashboard
/projects
/projects/new
/projects/[id]
/projects/[id]/brand-profile
/projects/[id]/accounts
/projects/[id]/assets
/content
/content/new
/content/[id]
/calendar
/prompts
/settings
```

### 12.2 主要组件

```text
AppHeader
Sidebar 或 TopNav
ProjectSelector
DashboardSummary
ProjectMatrix
ContentPipeline
AiReservedCostCard
ContentCalendar
ContentTaskList
ContentTaskEditor
AiGeneratePanel
AssetUploader
MetricForm
ReviewPanel
PromptTemplateEditor
```

---

## 13. MVP 环境变量

```env
APP_ENV=development
APP_PORT=3001

DATABASE_URL=postgresql://user:password@localhost:5432/ai_marketing

JWT_SECRET=change_me

REDIS_HOST=localhost
REDIS_PORT=6379

STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=./uploads

AI_DEFAULT_PROVIDER=openai_compatible
AI_DEFAULT_MODEL=your-model-name
AI_API_BASE_URL=https://api.example.com/v1
AI_API_KEY=your-api-key
```

---

## 14. MVP 部署架构

### 14.1 Docker Compose 服务

```yaml
services:
  web:
    image: ai-marketing-web
    ports:
      - "3000:3000"

  api:
    image: ai-marketing-api
    ports:
      - "3001:3001"
    env_file:
      - .env

  postgres:
    image: postgres:16
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7

  nginx:
    image: nginx
    ports:
      - "80:80"
      - "443:443"
```

### 14.2 生产建议

```text
前端：Next.js standalone 或静态部署
后端：Docker 部署
数据库：阿里云 RDS PostgreSQL
Redis：阿里云 Redis
文件：阿里云 OSS
反向代理：Nginx
HTTPS：Let's Encrypt 或阿里云证书
```

---

## 15. MVP 安全要求

```text
1. 所有 API 需要登录态
2. 管理员密码必须加密存储
3. AI API Key 不允许写在前端
4. 文件上传限制类型和大小
5. 上传文件不能直接公开敏感路径
6. 数据库定期备份
7. .env 不进入 Git
```

---

## 16. MVP 预留最终版扩展点

### 16.1 多用户权限预留

```text
User 表已存在
created_by 字段已存在
updated_by 字段已存在
PermissionGuard 可后续启用
project_id 已贯穿所有核心表
```

### 16.2 成本管理预留

```text
ai_call_logs 已记录 token 和成本字段
AIResponse 已包含 cost
模型 provider / model_name 已记录
后续可增加 ai_model_pricing、budget、cost_summary
```

### 16.3 模型路由预留

```text
AIRequest 支持 provider / model
AIGateway 支持 adapter
后续可增加 ModelRegistry 和 ModelRouter
```

### 16.4 工作流预留

```text
content_task.status 已存在
approval_status 已存在
publish_status 已存在
后续可增加 workflow_jobs 和 workflow_steps
```

---

## 17. MVP 开发顺序建议

```text
1. 初始化 monorepo
2. 搭建 Next.js + NestJS + PostgreSQL + Prisma
3. 实现登录
4. 实现项目管理
5. 实现品牌资料
6. 实现账号管理
7. 实现素材上传
8. 实现 Prompt 模板
9. 实现 AI Gateway
10. 实现内容任务
11. 实现 AI 文案 / 脚本 / 分镜生成
12. 实现内容日历
13. 实现手动数据录入
14. 实现 AI 数据复盘
15. 完善首页工作台
```

---

## 18. MVP 技术验收标准

```text
1. 项目可以创建、编辑、删除
2. 品牌资料可以保存并被 AI 调用
3. 账号资料可以关联项目
4. 素材可以上传并关联项目
5. Prompt 模板可以管理
6. AI 调用必须经过 AI Gateway
7. AI 生成结果可以保存为内容版本
8. 内容任务可以加入日历
9. 发布后数据可以人工录入
10. AI 可以生成复盘建议
11. ai_call_logs 能记录每次 AI 调用
12. 数据表保留权限和成本扩展字段
```

---

## 19. 给后续 AI 的技术提示

后续 AI 生成代码时，请遵守：

```text
这是一个 MVP 架构。
不要一开始实现复杂多用户权限和 AI 成本中心。
但必须保持代码结构可扩展。
所有 AI 调用通过 AI Gateway。
所有文件通过 StorageService。
所有核心业务数据带 project_id。
Prompt 模板从数据库或配置加载，不要硬编码在业务服务中。
MVP 可以先使用 OpenAI-compatible 模型适配器。
```

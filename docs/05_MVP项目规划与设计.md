# AI 品牌增长操作系统 MVP 项目规划与设计

> 文档类型：MVP 项目规划与综合设计  
> 适用阶段：从 0 到可开发、可验收的 MVP 阶段  
> 参考文档：`01_MVP版本_功能说明.md`、`02_MVP版本_技术架构.md`、`03_最终版本_功能说明.md`、`04_最终版本_技术架构.md`、`界面设计.md`  
> 核心目标：为后续代码开发、任务拆分、页面实现、接口设计和验收提供统一蓝图

---

## 1. 项目定位

### 1.1 产品一句话

AI 品牌增长操作系统是一个面向多项目、多账号、多平台的 AI 营销内容生产与复盘后台。

MVP 阶段先不追求完整自动化，而是跑通：

```text
项目资料录入
  -> AI 内容策划
  -> AI 文案 / 脚本 / 分镜 / 提示词生成
  -> 内容任务管理
  -> 内容日历排期
  -> 人工发布
  -> 手动录入数据
  -> AI 数据复盘
  -> 下一轮内容建议
```

### 1.2 MVP 的本质

MVP 不是“简单 AI 文案生成器”，而是一个可扩展的内容生产闭环系统。

它必须验证三件事：

1. 多项目资料能沉淀为 AI 生成上下文。
2. AI 生成结果能进入内容任务、版本、日历和复盘流程。
3. AI Gateway、Prompt 模板、StorageService、project_id 等核心架构约束能在第一版就建立。

### 1.3 长期目标对 MVP 的约束

最终版本会包含多用户权限、AI 成本中心、模型路由、Agent 工作流、自动发布和 ROI 分析。

MVP 暂不实现这些高级能力，但必须从第一天预留以下结构：

```text
organization_id / tenant_id
project_id
user_id / created_by / updated_by
approval_status
publish_status
provider / model_name
input_tokens / output_tokens
estimated_cost / actual_cost
ai_call_logs
permission guard hook
StorageService
PromptTemplate
ContentVersion
```

---

## 2. MVP 范围定义

### 2.1 必须包含

| 模块 | MVP 目标 |
|---|---|
| 登录认证 | 单管理员登录，JWT 鉴权，保护后台页面和 API |
| 首页工作台 | 展示项目、任务、AI 生成、日历、复盘等核心概览 |
| 项目管理 | 创建和维护多个业务项目 |
| 品牌资料 | 录入品牌、产品、客户、竞品、禁忌、语气等 AI 上下文 |
| 平台账号 | 管理项目下的小红书、抖音、视频号、TikTok 等账号资料 |
| 素材资产 | 上传和管理项目图片、视频、文档等素材元数据 |
| Prompt 模板 | 管理或内置 AI 任务模板，支持版本和输出 Schema |
| AI Gateway | 统一 AI 请求、模板渲染、模型调用、日志记录 |
| 内容策划 | 根据项目和账号生成选题、内容矩阵、一周计划 |
| 内容任务 | 创建、编辑、生成、发布、复盘内容任务 |
| 内容版本 | 保存 AI 生成版本、人工编辑版本和最终版本 |
| 内容日历 | 周视图排期，按项目和平台筛选 |
| 手动数据录入 | 发布后录入曝光、播放、互动、线索、成交等数据 |
| AI 数据复盘 | 基于内容和数据生成表现总结及下一轮建议 |
| 系统设置 | 管理基础配置、AI 模型配置占位、存储配置说明 |

### 2.2 明确不包含

MVP 阶段不开发：

```text
多用户 RBAC
复杂审批流
AI 成本中心完整看板
预算控制
模型自动路由和降级
自动发布到平台
自动抓取平台数据
AI 图片生成
AI 视频生成
Agent 编排
Kubernetes 生产部署
```

这些能力可以有页面入口或字段占位，但不能影响 MVP 主链路交付。

### 2.3 MVP 成功标准

MVP 完成后必须可以演示完整流程：

1. 管理员登录后台。
2. 创建至少 2 个项目。
3. 为每个项目录入品牌资料、平台账号和素材。
4. 使用 AI 生成内容选题。
5. 将选题保存为内容任务。
6. 对内容任务生成小红书文案、抖音脚本、分镜、图片提示词、视频提示词。
7. 人工编辑并保存最终版本。
8. 加入内容日历。
9. 标记人工发布。
10. 手动录入发布数据。
11. 调用 AI 生成复盘建议。
12. 每次 AI 调用都写入 `ai_call_logs`。

---

## 3. 用户与使用场景

### 3.1 MVP 用户

MVP 只有一个真实用户角色：

```text
管理员 / 运营负责人
```

该用户拥有全部操作权限。

### 3.2 主要业务场景

#### 场景 A：新项目启动

```text
创建项目
  -> 填写品牌资料
  -> 添加平台账号
  -> 上传素材
  -> 生成第一周内容计划
  -> 形成初始内容任务
```

#### 场景 B：日常内容生产

```text
选择项目
  -> 选择账号和平台
  -> 填写内容目标和补充要求
  -> AI 生成选题
  -> 选择选题创建任务
  -> AI 生成内容
  -> 人工编辑
  -> 排入日历
```

#### 场景 C：发布后复盘

```text
标记内容已发布
  -> 录入平台数据
  -> AI 分析表现
  -> 生成优化建议
  -> 创建下一轮内容任务
```

---

## 4. 核心设计原则

### 4.1 AI 调用必须统一入口

业务服务不能直接调用任何模型 SDK 或外部模型 API。

正确调用链：

```text
业务模块
  -> AIGatewayService
  -> PromptTemplateService
  -> ModelAdapter
  -> 外部模型 API
  -> ai_call_logs
```

### 4.2 Prompt 不写死在业务代码里

Prompt 可以在 MVP 初期以内置 seed 数据形式存在，但业务代码必须通过 `PromptTemplateService` 按 `task_type` 或 `code` 加载。

### 4.3 所有核心数据必须带 project_id

以下数据必须关联 `project_id`：

```text
brand_profiles
social_accounts
assets
content_tasks
calendar_items
ai_call_logs
```

内容指标、内容版本、复盘结果可通过 `content_task_id` 间接关联项目，但查询时必须能快速追溯到项目。

### 4.4 文件必须通过 StorageService

业务模块不能直接写本地路径或 OSS SDK。

统一使用：

```text
StorageService
  -> LocalStorageAdapter
  -> OssStorageAdapter
  -> S3StorageAdapter
```

MVP 开发可先实现 `LocalStorageAdapter`。

### 4.5 内容必须有版本

AI 生成内容、人工编辑内容、最终发布内容都不能只覆盖在 `content_tasks` 上。

必须写入 `content_versions`，并通过 `is_current` 标识当前版本。

### 4.6 先同步，预留异步

MVP 文本生成可以同步执行，降低复杂度。

但以下接口和数据结构必须为异步队列预留：

```text
ai-generation-queue
content-review-queue
asset-processing-queue
request_id
job_id
status
retry_count
error_message
```

---

## 5. 功能设计

### 5.1 登录认证

#### MVP 功能

```text
管理员登录
JWT 签发
获取当前用户
退出登录
登录状态保持
```

#### 页面

```text
/login
```

#### API

```text
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
```

#### 验收标准

1. 未登录访问后台页面会跳转登录页。
2. 登录后可访问所有后台页面。
3. 管理员密码必须加密存储。
4. JWT secret 只能来自环境变量。

---

### 5.2 首页工作台

#### MVP 功能

首页是运营总览，不是数据大屏。

需要展示：

```text
项目选择
本周任务数
待生成任务
待发布任务
待复盘任务
最近 AI 生成记录
最近复盘建议
内容生产流水线
本周内容日历
AI 成本预留卡片
```

#### 页面

```text
/dashboard
```

#### 关键组件

```text
DashboardTitle
ProjectSelector
DashboardSummary
ProjectMatrix
ContentPipeline
AiReservedCostCard
RecentAiGenerations
RecentReviews
WeeklyCalendar
```

#### MVP 成本卡片处理

MVP 不做完整成本中心，但首页保留成本卡片：

```text
AI 成本中心
MVP 暂未启用
当前已记录 AI 调用日志，后续可开启成本统计
```

---

### 5.3 项目管理

#### MVP 功能

```text
项目列表
创建项目
编辑项目
查看项目详情
启用 / 停用项目
删除项目或软删除
```

#### 页面

```text
/projects
/projects/new
/projects/[id]
```

#### 核心字段

```text
name
industry
description
target_customer
main_products
brand_keywords
status
created_by
updated_by
```

#### API

```text
GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
```

#### 验收标准

1. 可以创建多个项目。
2. 项目详情能聚合品牌资料、账号、素材和内容任务摘要。
3. 后续所有项目级页面可通过项目选择器切换当前项目。

---

### 5.4 品牌资料

#### MVP 功能

品牌资料是 AI 生成上下文的核心。

需要管理：

```text
品牌名称
品牌简介
主营产品 / 服务
核心卖点
目标客户
价格区间
成交路径
常见客户问题
竞品信息
内容禁忌
品牌语气
视觉风格
补充说明
```

#### 页面

```text
/projects/[id]/brand-profile
```

#### API

```text
GET /api/projects/:projectId/brand-profile
PUT /api/projects/:projectId/brand-profile
```

#### AI 上下文要求

AI Gateway 生成内容时必须能读取：

```text
project
brand_profile
social_account
assets_summary
historical_content_summary
```

---

### 5.5 平台账号

#### MVP 功能

只管理账号资料，不做平台授权。

支持平台：

```text
小红书
抖音
视频号
TikTok
Instagram
B站
公众号
其他
```

#### 页面

```text
/projects/[id]/accounts
```

#### 核心字段

```text
platform
account_name
homepage_url
positioning
target_audience
content_style
conversion_goal
follower_count
status
extra
```

#### API

```text
GET    /api/projects/:projectId/accounts
POST   /api/projects/:projectId/accounts
GET    /api/accounts/:id
PUT    /api/accounts/:id
DELETE /api/accounts/:id
```

---

### 5.6 素材资产

#### MVP 功能

```text
上传图片、视频、文档
保存文件元数据
素材标签
素材描述
AI 可用性标记
素材列表筛选
素材删除
```

#### 页面

```text
/projects/[id]/assets
```

#### API

```text
GET    /api/projects/:projectId/assets
POST   /api/projects/:projectId/assets/upload
GET    /api/assets/:id
PUT    /api/assets/:id
DELETE /api/assets/:id
```

#### 存储要求

MVP 开发：

```text
STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=./uploads
```

生产预留：

```text
STORAGE_DRIVER=oss | s3
```

---

### 5.7 Prompt 模板

#### MVP 必备模板

```text
content_plan_v1
xiaohongshu_copy_v1
douyin_script_v1
video_storyboard_v1
image_prompt_v1
video_prompt_v1
content_review_v1
```

#### 页面

```text
/prompts
```

#### 核心字段

```text
code
name
task_type
version
system_prompt
user_prompt_template
output_schema
variables
status
```

#### 验收标准

1. AI Gateway 不能使用硬编码 Prompt。
2. Prompt 可以内置初始化，但必须存在表结构或配置加载层。
3. 输出尽量要求 JSON 结构。

---

### 5.8 AI Gateway

#### MVP 职责

```text
统一 AI 请求入口
加载 Prompt 模板
渲染上下文变量
调用 OpenAI-compatible Adapter
解析结构化响应
保存 ai_call_logs
返回统一 AIResponse
```

#### MVP Model Adapter

先实现：

```text
OpenAICompatibleAdapter
```

兼容 OpenAI、DeepSeek、通义、豆包等 OpenAI-compatible API。

#### 标准任务类型

```text
content_plan
xiaohongshu_copy
douyin_script
video_storyboard
image_prompt
video_prompt
content_review
```

#### API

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

### 5.9 内容策划

#### MVP 功能

```text
选择项目
选择平台账号
选择内容目标
选择内容周期
填写补充要求
AI 生成选题列表
AI 生成一周内容计划
保存选题为内容任务
```

#### 输出结构

```json
{
  "directions": ["string"],
  "topics": [
    {
      "title": "string",
      "platform": "xiaohongshu",
      "contentType": "note",
      "contentGoal": "lead",
      "targetAudience": "string",
      "priority": "high",
      "recommendedPublishAt": "2026-05-11T10:00:00+08:00",
      "reason": "string"
    }
  ]
}
```

---

### 5.10 内容任务与版本

#### 内容任务功能

```text
创建内容任务
编辑任务基础信息
查看任务列表
按项目、平台、状态筛选
AI 生成内容
人工编辑内容
保存内容版本
标记任务状态
设置计划发布时间
标记实际发布
归档任务
```

#### 页面

```text
/content
/content/new
/content/[id]
```

#### 内容状态

```text
draft
planning
generated
editing
ready
published
reviewed
archived
```

#### 发布状态

```text
not_published
scheduled
published
failed
```

#### 版本类型

```text
ai_generated
human_edited
final
```

#### API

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

### 5.11 内容日历

#### MVP 功能

```text
周视图
月视图可选
按项目筛选
按平台筛选
点击进入内容任务详情
调整计划日期
```

#### 页面

```text
/calendar
```

#### API

```text
GET    /api/calendar
POST   /api/calendar/items
PUT    /api/calendar/items/:id
DELETE /api/calendar/items/:id
```

#### MVP 交互取舍

拖拽调整日期可以后置。第一版用编辑弹窗或详情页调整日期即可。

---

### 5.12 手动数据录入

#### MVP 功能

```text
录入曝光
录入播放
录入点赞
录入收藏
录入评论
录入分享
录入私信
录入线索
录入成交
录入成交金额
录入备注
```

#### 页面入口

```text
内容任务详情页
数据录入页
数据复盘页
```

#### API

```text
GET  /api/content-tasks/:id/metrics
POST /api/content-tasks/:id/metrics
PUT  /api/metrics/:id
```

---

### 5.13 AI 数据复盘

#### MVP 功能

基于内容版本和手动指标，调用 AI 生成：

```text
表现总结
成功原因
失败原因
下一条内容建议
是否继续放大
是否停止该方向
标题优化建议
封面优化建议
转化优化建议
```

#### API

```text
POST /api/content-tasks/:id/review
GET  /api/content-tasks/:id/reviews
```

#### 验收标准

1. 复盘结果保存到 `content_reviews`。
2. AI 原始输出保存到 `ai_raw_output`。
3. 可以从复盘建议创建新的内容任务。

---

## 6. 技术架构设计

### 6.1 总体架构

MVP 使用模块化单体，不拆微服务。

```text
Browser
  -> Next.js Web
  -> NestJS API
    -> Auth Module
    -> Project Module
    -> Brand Profile Module
    -> Account Module
    -> Asset Module
    -> Content Task Module
    -> Prompt Template Module
    -> AI Gateway Module
    -> Calendar Module
    -> Metric Module
    -> Review Module
    -> Storage Module
  -> PostgreSQL
  -> Redis / BullMQ 预留
  -> Local Storage / OSS / S3
  -> External AI API
```

### 6.2 推荐技术栈

#### 前端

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
lucide-react
```

#### 后端

```text
NestJS
TypeScript
Prisma
PostgreSQL
JWT
Multer / Stream Upload
```

#### AI 与队列

```text
MVP：NestJS 内同步调用文本模型
预留：Redis + BullMQ
后续：Python Worker / FastAPI
```

### 6.3 Monorepo 结构

```text
BrandGrowthHub/
  apps/
    web/
    api/
  packages/
    shared/
  docs/
  docker-compose.yml
  README.md
```

### 6.4 前端目录建议

```text
apps/web/src/
  app/
    login/
    dashboard/
    projects/
    projects/[id]/
    projects/[id]/brand-profile/
    projects/[id]/accounts/
    projects/[id]/assets/
    content/
    content/new/
    content/[id]/
    calendar/
    prompts/
    settings/
  components/
    layout/
    dashboard/
    project/
    account/
    asset/
    content/
    calendar/
    ai/
    ui/
  lib/
    api.ts
    auth.ts
    constants.ts
    types.ts
    utils.ts
  store/
    useAuthStore.ts
    useProjectStore.ts
```

### 6.5 后端目录建议

```text
apps/api/src/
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
    social-accounts/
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

### 6.6 数据库核心表

MVP 需要以下核心表：

```text
users
projects
brand_profiles
social_accounts
assets
prompt_templates
content_tasks
content_versions
ai_call_logs
calendar_items
content_metrics
content_reviews
```

后续预留：

```text
organizations
roles
permissions
ai_model_pricing
project_ai_budgets
workflow_jobs
workflow_steps
ai_agents
approval_requests
publish_records
```

### 6.7 统一响应格式

```ts
export interface ApiResponse<T> {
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
}
```

### 6.8 AIRequest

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
    context?: Record<string, unknown>;
  };
  options?: {
    provider?: string;
    model?: string;
    temperature?: number;
    requireJson?: boolean;
  };
}
```

### 6.9 AIResponse

```ts
export interface AIResponse {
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
}
```

### 6.10 环境变量

```env
APP_ENV=development
APP_PORT=3001

DATABASE_URL=postgresql://user:password@localhost:5432/brand_growth_hub

JWT_SECRET=change_me
JWT_EXPIRES_IN=7d

REDIS_HOST=localhost
REDIS_PORT=6379

STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=./uploads

AI_DEFAULT_PROVIDER=openai_compatible
AI_DEFAULT_MODEL=your-model-name
AI_API_BASE_URL=https://api.example.com/v1
AI_API_KEY=your-api-key
```

### 6.11 安全要求

1. 所有后台 API 默认需要 JWT。
2. AI API Key 只能在服务端环境变量中读取。
3. 密码必须使用安全哈希。
4. 上传文件需要限制类型和大小。
5. 上传文件不直接暴露本地绝对路径。
6. `.env` 不进入 Git。
7. 所有 AI 调用写 `request_id`，便于排查。

---

## 7. UI 设计

### 7.1 视觉方向

采用 `界面设计.md` 中的“浅色高级 SaaS 风格”。

关键词：

```text
简洁
专业
高级
品牌中性
信息清晰
多项目适配
适合长期运营
```

### 7.2 色彩规范

```css
--color-primary: #2457FF;
--color-secondary: #7B61FF;
--color-text: #151927;
--color-muted: #667085;
--color-page: #F6F7FB;
--color-card: #FFFFFF;
--color-border: #E6E8EF;
--color-success: #15B881;
--color-warning: #F59E0B;
--color-danger: #EF4444;
```

### 7.3 布局原则

#### 桌面端

```text
顶部导航
页面标题区
运营概览 + AI 成本预留卡片
三栏主体：项目矩阵 / 内容流水线 / 智能信息
底部内容日历
```

#### 平板端

```text
概览卡片上下排列
主体区域改为双栏或单栏
内容流水线改为 2 列
```

#### 手机端

```text
顶部导航折叠
所有模块单列
项目矩阵纵向列表
内容日历单列展示
按钮全宽或自适应
```

### 7.4 导航结构

MVP 顶部或侧边主导航：

```text
总览
项目
内容
日历
素材
Prompt
设置
```

成本、模型、审批、用户权限可以显示为禁用或后置入口，不建议在 MVP 主导航中过度突出。

### 7.5 页面清单

| 页面 | 路由 | 设计重点 |
|---|---|---|
| 登录页 | `/login` | 简洁、可信、聚焦登录 |
| 首页工作台 | `/dashboard` | 多项目概览、内容流水线、日历、AI 预留模块 |
| 项目列表 | `/projects` | 项目卡片 / 表格、状态、快速入口 |
| 项目详情 | `/projects/[id]` | 项目资料摘要、账号、素材、内容任务入口 |
| 品牌资料 | `/projects/[id]/brand-profile` | 长表单分区、AI 上下文完整性提示 |
| 账号管理 | `/projects/[id]/accounts` | 平台标签、账号定位、目标人群 |
| 素材资产 | `/projects/[id]/assets` | 上传区、素材网格、标签筛选 |
| 内容列表 | `/content` | 状态筛选、平台筛选、项目筛选 |
| 新建内容 | `/content/new` | 选择项目、账号、目标，生成选题 |
| 内容详情 | `/content/[id]` | AI 生成、版本、编辑、日历、指标、复盘 |
| 内容日历 | `/calendar` | 周视图优先，月视图可后置 |
| Prompt 模板 | `/prompts` | 模板列表、编辑、版本、输出 Schema |
| 设置 | `/settings` | 管理员、AI 配置、存储配置说明 |

### 7.6 首页模块设计

首页推荐布局：

```text
AppHeader
DashboardTitle
OverviewSection
  - KpiOverviewCard
  - AiReservedCostCard
MainGrid
  - ProjectMatrix
  - ContentPipeline
  - RightPanel
      - RecentAiGenerations
      - RecentReviews
WeeklyCalendar
```

### 7.7 内容详情页设计

内容详情页是 MVP 最关键页面。

建议分为：

```text
顶部：任务标题、状态、项目、平台、操作按钮
左侧：任务基础信息和 AI 上下文摘要
中间：当前内容版本编辑区
右侧：AI 生成面板、版本记录、状态流转
底部：日历排期、指标录入、复盘建议
```

核心交互：

1. 点击“生成内容”调用 AI Gateway。
2. 生成结果自动保存为 `ai_generated` 版本。
3. 用户编辑后保存为 `human_edited` 版本。
4. 用户设为最终版后保存为 `final` 版本。
5. 标记待发布后可加入日历。
6. 标记已发布后展示数据录入和复盘入口。

### 7.8 表单设计原则

1. 长表单必须分区，不做单个超长页面。
2. 每个输入项给出简短示例。
3. AI 相关字段必须说明“会用于生成上下文”。
4. 保存按钮固定在页面底部或右上角。
5. 必填字段要少，避免阻塞初次录入。

### 7.9 状态设计

所有列表页面必须设计：

```text
空状态
加载状态
错误状态
无权限占位状态
无数据筛选结果状态
```

MVP 虽然只有管理员，但无权限状态可以作为未来权限系统占位组件保留。

---

## 8. 开发计划

### 8.1 阶段划分

#### 阶段 0：项目脚手架

目标：可启动、可连接数据库、可登录。

任务：

```text
初始化 monorepo
搭建 Next.js
搭建 NestJS
接入 Prisma + PostgreSQL
配置环境变量
实现用户表和管理员 seed
实现登录和 JWT
实现基础布局和路由守卫
```

验收：

```text
web 和 api 可本地启动
管理员可登录
未登录页面被保护
```

#### 阶段 1：项目资料闭环

目标：完成项目、品牌、账号、素材基础资料。

任务：

```text
项目 CRUD
品牌资料编辑
账号 CRUD
素材上传和列表
StorageService
首页项目矩阵
```

验收：

```text
可以创建项目并补齐项目资料
素材文件可上传并关联项目
```

#### 阶段 2：AI Gateway 与 Prompt

目标：建立 AI 调用标准链路。

任务：

```text
prompt_templates 表
PromptTemplateService
AIRequest / AIResponse 类型
OpenAICompatibleAdapter
AIGatewayService
ai_call_logs
Prompt 模板管理页
```

验收：

```text
任意 AI 生成都经过 AI Gateway
调用日志可查询
Prompt 不硬编码在业务服务中
```

#### 阶段 3：内容生产

目标：跑通内容策划和内容生成。

任务：

```text
内容任务 CRUD
内容版本表
AI 选题生成
小红书文案生成
抖音脚本生成
分镜生成
图片 / 视频提示词生成
内容详情页编辑器
```

验收：

```text
可以从 AI 选题创建内容任务
可以生成并保存多个内容版本
可以人工编辑并设置最终版本
```

#### 阶段 4：日历、数据、复盘

目标：完成发布后闭环。

任务：

```text
内容日历周视图
计划发布时间维护
发布状态维护
手动数据录入
AI 数据复盘
从复盘建议创建新任务
```

验收：

```text
内容可进入日历
发布后可录入数据
AI 可生成复盘建议并保存
```

#### 阶段 5：体验完善与交付

目标：形成可演示、可继续迭代的 MVP。

任务：

```text
首页工作台完善
列表筛选和分页
错误处理
空状态
加载状态
基础数据 seed
接口文档
部署文档
端到端演示数据
```

验收：

```text
完整 MVP 主链路可演示
主要异常有提示
后续开发者能根据文档继续实现
```

### 8.2 推荐开发顺序

```text
1. 初始化仓库结构
2. 数据库 schema
3. Auth
4. Project
5. BrandProfile
6. SocialAccount
7. Storage + Asset
8. PromptTemplate
9. AI Gateway
10. ContentTask
11. ContentVersion
12. AI 内容策划和生成
13. Calendar
14. Metric
15. Review
16. Dashboard
17. Settings
18. 验收和演示数据
```

### 8.3 优先级

#### P0

```text
认证
项目
品牌资料
Prompt
AI Gateway
内容任务
内容版本
AI 生成
AI 调用日志
```

#### P1

```text
账号
素材
内容日历
手动指标
AI 复盘
首页工作台
```

#### P2

```text
Prompt 可视化编辑增强
AI 调用日志页面
模型配置页面
月视图日历
成本预留展示
基础图表
```

---

## 9. 数据模型摘要

### 9.1 核心关系

```text
User
  -> Project.created_by

Project
  -> BrandProfile
  -> SocialAccount
  -> Asset
  -> ContentTask
  -> CalendarItem
  -> AICallLog

ContentTask
  -> ContentVersion
  -> CalendarItem
  -> ContentMetric
  -> ContentReview
  -> AICallLog
```

### 9.2 状态字段

```text
project.status: active | inactive | archived
social_account.status: active | inactive
content_task.status: draft | planning | generated | editing | ready | published | reviewed | archived
content_task.publish_status: not_published | scheduled | published | failed
content_task.approval_status: not_required | pending | approved | rejected
content_version.version_type: ai_generated | human_edited | final
calendar_item.status: planned | ready | published | reviewed | cancelled
ai_call_log.status: success | failed
```

### 9.3 索引建议

```text
projects(status)
brand_profiles(project_id)
social_accounts(project_id, platform)
assets(project_id, asset_type)
content_tasks(project_id, status)
content_tasks(project_id, platform)
content_tasks(planned_publish_at)
content_versions(content_task_id, is_current)
calendar_items(project_id, planned_date)
content_metrics(content_task_id, metric_date)
ai_call_logs(project_id, task_type, created_at)
```

---

## 10. API 设计原则

### 10.1 资源命名

```text
使用 REST 风格
统一 /api 前缀
资源使用复数
项目级资源优先包含 projectId
```

### 10.2 查询约定

列表接口统一支持：

```text
page
pageSize
keyword
status
projectId
platform
dateFrom
dateTo
```

### 10.3 错误码建议

```text
AUTH_INVALID_CREDENTIALS
AUTH_UNAUTHORIZED
RESOURCE_NOT_FOUND
VALIDATION_ERROR
PROJECT_REQUIRED
AI_PROVIDER_ERROR
AI_RESPONSE_PARSE_ERROR
AI_PROMPT_TEMPLATE_NOT_FOUND
STORAGE_UPLOAD_FAILED
CONTENT_VERSION_CONFLICT
```

---

## 11. 验收清单

### 11.1 功能验收

```text
[ ] 管理员可以登录和退出
[ ] 可以创建、编辑、停用项目
[ ] 可以编辑项目品牌资料
[ ] 可以添加平台账号
[ ] 可以上传素材并保存元数据
[ ] 可以管理 Prompt 模板或加载内置模板
[ ] AI 调用统一经过 AI Gateway
[ ] AI 调用日志记录 request_id、provider、model_name、token、status
[ ] 可以生成内容选题
[ ] 可以将选题保存为内容任务
[ ] 可以生成小红书文案
[ ] 可以生成抖音脚本
[ ] 可以生成分镜
[ ] 可以生成图片 / 视频提示词
[ ] AI 生成结果保存为内容版本
[ ] 人工编辑结果保存为内容版本
[ ] 可以加入内容日历
[ ] 可以标记已发布
[ ] 可以录入发布后数据
[ ] 可以生成并保存 AI 复盘
```

### 11.2 架构验收

```text
[ ] 业务代码不直接依赖模型 SDK
[ ] Prompt 不硬编码在业务服务中
[ ] 文件上传通过 StorageService
[ ] 核心业务表带 project_id
[ ] 内容有 content_versions
[ ] AI 调用有 ai_call_logs
[ ] 预留 created_by / updated_by
[ ] 预留 approval_status / publish_status
[ ] 预留 provider / model_name / cost 字段
```

### 11.3 UI 验收

```text
[ ] 页面使用浅色高级 SaaS 风格
[ ] 首页有项目矩阵、内容流水线、日历和 AI 预留卡片
[ ] 内容详情页支持生成、编辑、版本、发布、数据、复盘
[ ] 表单分区清晰
[ ] 列表支持筛选和空状态
[ ] 桌面端布局完整
[ ] 移动端可基本使用
```

---

## 12. 风险与处理策略

### 12.1 AI 输出不稳定

风险：模型返回非 JSON 或内容结构不完整。

策略：

```text
Prompt 强制输出 JSON
AI Gateway 做解析和 fallback
保存原始输出 ai_raw_output
前端允许人工修正
```

### 12.2 MVP 范围膨胀

风险：过早开发成本中心、Agent、自动发布导致主链路延期。

策略：

```text
严格执行 P0 / P1 / P2
成本和权限只做字段与入口预留
高级能力写入后续路线图
```

### 12.3 项目资料不足导致生成质量差

风险：用户没有填写完整品牌资料，AI 生成泛化内容。

策略：

```text
品牌资料页显示完整度
AI 生成前提示缺失字段
允许补充 user_requirement
记录素材描述和历史内容摘要
```

### 12.4 文件存储后期迁移

风险：本地文件路径写死，后续迁移 OSS 成本高。

策略：

```text
必须使用 StorageService
数据库保存 storage_key 和 file_url
业务不感知具体存储驱动
```

---

## 13. 后续路线图

### 13.1 MVP 后第一阶段

```text
多用户
角色权限
AI 调用成本统计
模型价格配置
AI 调用日志可视化
项目预算
成本预警
```

### 13.2 第二阶段

```text
Agent 配置
Workflow Job
Workflow Step
异步队列
失败重试
任务暂停和恢复
```

### 13.3 第三阶段

```text
图片生成 Adapter
视频生成 Adapter
高成本审批
素材版本
视觉审核
```

### 13.4 第四阶段

```text
平台数据自动回流
ROI 分析
内容 A/B 测试
模型性价比评分
自动创建下一轮内容计划
```

---

## 14. 给后续开发 AI 的指令

后续生成代码时必须遵守：

```text
这是一个 AI 营销平台 MVP，不是普通 CRUD 后台。
当前目标是跑通项目资料 -> AI 生成 -> 内容任务 -> 内容日历 -> 手动数据 -> AI 复盘闭环。
不要在 MVP 阶段实现复杂 RBAC、成本中心、Agent 工作流和自动发布。
但数据库字段、服务边界和代码结构必须为这些能力预留扩展点。
所有 AI 调用必须经过 AI Gateway。
所有模型接入必须通过 Model Adapter。
所有 Prompt 必须通过 PromptTemplateService 加载。
所有文件必须通过 StorageService。
所有核心业务数据必须带 project_id。
所有 AI 结果必须能保存为 ContentVersion。
所有 AI 调用必须写入 ai_call_logs。
```


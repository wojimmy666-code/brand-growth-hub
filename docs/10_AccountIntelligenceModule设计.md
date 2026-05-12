# AccountIntelligenceModule 设计文档

> 目的：定义 MVP 阶段“账号智能分析子系统”的业务边界、技术架构、数据模型、API、页面流程和实施顺序。该模块用于支持“输入社交媒体账号地址 -> 获取账号资料 -> 寻找对标账号 -> 分析差距 -> 生成后续运营方案”的完整闭环。

---

## 1. 模块定位

`AccountIntelligenceModule` 是建立在 `ProjectModule`、`SocialAccountModule`、`BrandProfileModule` 和 `AIGatewayModule` 之上的账号诊断与运营策略模块。

它不是简单的账号 CRUD，也不是全平台爬虫系统。它的核心价值是把一个社交媒体账号转化为可分析、可对标、可行动的运营资产。

核心链路：

```text
账号地址 -> 平台识别 -> 账号档案 -> 数据快照 -> 对标账号 -> 差距分析 -> 运营方案
```

---

## 2. 设计原则

### 2.1 业务原则

- 所有分析必须归属于某个 `projectId`
- 分析对象优先关联现有 `SocialAccount`
- 同一账号可以有多次分析任务
- 账号数据必须做快照，不只保存最新值
- AI 输出必须保留原始分析结果和结构化结论
- 对标账号必须可人工确认，不能完全依赖自动发现

### 2.2 技术原则

- 平台数据接入必须通过 `Connector Adapter`
- AI 分析必须统一走 `AIGatewayService`
- Prompt 模板必须统一走 `PromptsService`
- 平台 API 能力必须配置化，不能写死在业务逻辑里
- 不同平台的数据能力不一致，前端必须展示采集状态和缺失原因
- MVP 阶段允许人工补录数据，不能因为平台 API 不开放而阻断流程

### 2.3 合规原则

- 优先使用官方 API、授权 API、用户主动提供的数据
- 不把“绕过登录、绕过风控、批量抓取私域数据”作为系统能力
- 对没有官方开放能力的平台，MVP 只做 URL 解析、人工补录和 AI 分析
- 每次数据采集要记录数据来源、采集时间和采集状态

---

## 3. MVP 范围

### 3.1 MVP 必须支持

- 输入社交媒体账号主页地址
- 自动识别平台
- 自动解析账号 handle / profileUrl
- 创建或更新 `SocialAccount`
- 记录账号数据快照
- 支持人工补录账号基础信息
- 支持人工录入 3-5 个对标账号
- 生成账号基础诊断报告
- 生成对标账号分析报告
- 生成当前账号不足分析
- 生成 30 天运营方案
- 保存每次分析任务和结果

### 3.2 MVP 暂不承诺

- 全平台自动抓取完整账号数据
- 全平台自动发现对标账号
- 自动获取私域数据、后台数据、粉丝画像
- 自动发布内容
- 自动评论、私信、互动
- 高频批量采集
- 绕过平台授权的数据能力

---

## 4. 支持平台与能力分级

平台支持分为 4 个等级：

| 等级 | 名称 | 说明 |
| --- | --- | --- |
| L0 | URL 解析 | 仅识别平台、账号地址、handle |
| L1 | 公开资料 | 获取昵称、头像、简介、公开粉丝数等 |
| L2 | 内容样本 | 获取近期公开内容、发布时间、互动数 |
| L3 | 授权洞察 | 通过用户授权获取粉丝画像、主页访问、内容表现等 |

MVP 默认目标：

| 平台 | MVP 能力目标 | 说明 |
| --- | --- | --- |
| 抖音 | L0 + 人工补录，后续接 L1/L3 | 用户公开信息和粉丝数据依赖授权与权限 |
| 小红书 | L0 + 人工补录 | 官方开放能力偏小程序/商家场景，公开账号数据能力需谨慎评估 |
| 知乎 | L0 + 人工补录 | 优先做 URL 解析和内容样本人工补录 |
| TikTok | L0，授权后 L1/L2 | Display API 可获取授权用户 profile 和视频信息 |
| Instagram | L0，授权后 L3 | Insights 面向 business / creator 账号 |
| Facebook | L0，授权后 L3 | Page Insights 需要页面权限和满足指标条件 |
| 微博 | L0 + 人工补录，后续接开放平台 | 需核对微博开放平台当前接口权限 |
| X | L0，接 API 后 L1/L2 | X API 支持用户、帖子、搜索等能力，按计划和权限开放 |

---

## 5. 子模块拆分

### 5.1 AccountResolver

职责：

- 接收账号 URL
- 判断平台
- 解析账号 handle、profileUrl、externalUserId
- 标准化 URL
- 创建或更新 `SocialAccount`

输入示例：

```json
{
  "url": "https://www.tiktok.com/@nike",
  "projectId": "1"
}
```

输出示例：

```json
{
  "platform": "tiktok",
  "handle": "nike",
  "profileUrl": "https://www.tiktok.com/@nike",
  "confidence": 0.98
}
```

### 5.2 SocialDataConnector

职责：

- 抽象不同平台的数据获取方式
- 每个平台实现一个 adapter
- 返回统一的标准数据结构
- 标记每项数据的来源和可信度

接口建议：

```ts
interface SocialPlatformConnector {
  platform: SocialPlatform;
  capabilities: PlatformCapability;
  resolve(input: ResolveAccountInput): Promise<ResolvedAccount>;
  fetchProfile(input: FetchProfileInput): Promise<AccountProfileResult>;
  fetchRecentContents(input: FetchContentsInput): Promise<ContentSampleResult>;
  fetchInsights?(input: FetchInsightsInput): Promise<AccountInsightResult>;
}
```

### 5.3 AccountSnapshot

职责：

- 保存账号某个时间点的数据
- 支持后续增长趋势分析
- 避免只保存最新值导致历史丢失

### 5.4 CompetitorDiscovery

职责：

- 根据项目行业、品牌画像、产品、关键词和平台生成对标账号候选
- MVP 阶段先支持人工添加对标账号
- 后续再扩展搜索 API 和 AI 推荐

### 5.5 BenchmarkAnalysis

职责：

- 分析对标账号定位
- 分析对标账号内容结构
- 分析对标账号发布频率
- 分析对标账号爆款内容模式
- 对比当前账号与对标账号差距

### 5.6 OperationPlan

职责：

- 生成账号优化建议
- 生成内容栏目建议
- 生成发布节奏
- 生成 30 天行动计划
- 生成指标目标和复盘周期

---

## 6. 数据模型设计

### 6.1 扩展 SocialAccount

现有 `SocialAccount` 已包含：

- `projectId`
- `platform`
- `accountName`
- `homepageUrl`
- `positioning`
- `targetAudience`
- `contentStyle`
- `conversionGoal`
- `followerCount`
- `extra`
- `status`

建议后续扩展字段：

```prisma
model SocialAccount {
  handle         String?   @db.VarChar(128)
  externalUserId String?  @map("external_user_id") @db.VarChar(128)
  avatarUrl      String?  @map("avatar_url")
  bio            String?
  verified       Boolean  @default(false)
  followingCount Int      @default(0) @map("following_count")
  contentCount   Int      @default(0) @map("content_count")
  lastSyncedAt   DateTime? @map("last_synced_at")
  dataSource     String?  @map("data_source") @db.VarChar(64)
  authStatus     String   @default("none") @map("auth_status") @db.VarChar(32)
}
```

如果不想立即改现有表，MVP 可先把这些字段放入 `extra`，后续再迁移到显式字段。

### 6.2 SocialAccountSnapshot

用于保存账号快照。

```prisma
model SocialAccountSnapshot {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  accountId       BigInt   @map("account_id")
  platform        String   @db.VarChar(64)
  accountName     String?  @map("account_name") @db.VarChar(128)
  handle          String?  @db.VarChar(128)
  profileUrl      String?  @map("profile_url")
  avatarUrl       String?  @map("avatar_url")
  bio             String?
  followerCount   Int      @default(0) @map("follower_count")
  followingCount  Int      @default(0) @map("following_count")
  contentCount    Int      @default(0) @map("content_count")
  avgEngagement   Decimal? @map("avg_engagement") @db.Decimal(12, 4)
  rawData         Json?    @map("raw_data")
  source          String   @default("manual") @db.VarChar(64)
  status          String   @default("success") @db.VarChar(32)
  errorMessage    String?  @map("error_message")
  capturedAt      DateTime @default(now()) @map("captured_at")
  createdAt       DateTime @default(now()) @map("created_at")
}
```

### 6.3 SocialContentSample

用于保存近期内容样本。

```prisma
model SocialContentSample {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  accountId       BigInt   @map("account_id")
  snapshotId      BigInt?  @map("snapshot_id")
  platform        String   @db.VarChar(64)
  externalPostId  String?  @map("external_post_id") @db.VarChar(128)
  postUrl         String?  @map("post_url")
  title           String?  @db.VarChar(255)
  body            String?
  mediaType       String?  @map("media_type") @db.VarChar(64)
  publishedAt     DateTime? @map("published_at")
  likeCount       Int      @default(0) @map("like_count")
  commentCount    Int      @default(0) @map("comment_count")
  shareCount      Int      @default(0) @map("share_count")
  collectCount    Int      @default(0) @map("collect_count")
  viewCount       Int      @default(0) @map("view_count")
  rawData         Json?    @map("raw_data")
  createdAt       DateTime @default(now()) @map("created_at")
}
```

### 6.4 CompetitorAccount

用于保存对标账号。

```prisma
model CompetitorAccount {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  sourceAccountId BigInt?  @map("source_account_id")
  platform        String   @db.VarChar(64)
  accountName     String   @map("account_name") @db.VarChar(128)
  profileUrl      String?  @map("profile_url")
  handle          String?  @db.VarChar(128)
  reason          String?
  relationType    String   @default("benchmark") @map("relation_type") @db.VarChar(32)
  confirmStatus   String   @default("pending") @map("confirm_status") @db.VarChar(32)
  extra           Json?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
}
```

### 6.5 AccountAnalysisRun

用于记录一次分析任务。

```prisma
model AccountAnalysisRun {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  accountId       BigInt   @map("account_id")
  snapshotId      BigInt?  @map("snapshot_id")
  runType         String   @map("run_type") @db.VarChar(64)
  status          String   @default("pending") @db.VarChar(32)
  input           Json?
  result          Json?
  summary         String?
  errorMessage    String?  @map("error_message")
  createdBy       BigInt?  @map("created_by")
  createdAt       DateTime @default(now()) @map("created_at")
  completedAt     DateTime? @map("completed_at")
}
```

### 6.6 OperationPlan 和 OperationPlanItem

用于保存运营方案和行动项。

```prisma
model OperationPlan {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  accountId       BigInt   @map("account_id")
  analysisRunId   BigInt?  @map("analysis_run_id")
  title           String   @db.VarChar(255)
  objective       String?
  strategySummary String?  @map("strategy_summary")
  periodStart     DateTime? @map("period_start") @db.Date
  periodEnd       DateTime? @map("period_end") @db.Date
  status          String   @default("draft") @db.VarChar(32)
  rawPlan         Json?    @map("raw_plan")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
}

model OperationPlanItem {
  id              BigInt   @id @default(autoincrement())
  planId          BigInt   @map("plan_id")
  itemType        String   @map("item_type") @db.VarChar(64)
  title           String   @db.VarChar(255)
  description     String?
  priority        String   @default("medium") @db.VarChar(32)
  dueDate         DateTime? @map("due_date") @db.Date
  status          String   @default("todo") @db.VarChar(32)
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")
}
```

---

## 7. 状态设计

### 7.1 authStatus

用于 `SocialAccount`：

- `none`
- `required`
- `authorized`
- `expired`
- `failed`

### 7.2 snapshot status

用于 `SocialAccountSnapshot`：

- `success`
- `partial`
- `manual`
- `failed`

### 7.3 competitor confirmStatus

用于 `CompetitorAccount`：

- `pending`
- `confirmed`
- `rejected`

### 7.4 analysisRun status

用于 `AccountAnalysisRun`：

- `pending`
- `running`
- `success`
- `failed`

### 7.5 operationPlan status

用于 `OperationPlan`：

- `draft`
- `active`
- `completed`
- `archived`

---

## 8. API 设计

### 8.1 解析账号 URL

`POST /api/projects/:projectId/account-intelligence/resolve`

用途：

- 输入账号主页地址
- 识别平台和账号标识
- 可选创建或更新 `SocialAccount`

请求：

```json
{
  "url": "https://www.tiktok.com/@nike",
  "createAccount": true
}
```

### 8.2 同步账号基础信息

`POST /api/projects/:projectId/accounts/:accountId/intelligence/sync`

用途：

- 调用对应平台 connector
- 获取可用账号信息
- 写入 `SocialAccountSnapshot`
- 回写 `SocialAccount` 的基础字段

### 8.3 手动保存账号快照

`POST /api/projects/:projectId/accounts/:accountId/intelligence/snapshots`

用途：

- 当平台 API 不可用时，允许用户手动录入账号数据
- 保持后续分析流程不阻断

### 8.4 获取账号快照列表

`GET /api/projects/:projectId/accounts/:accountId/intelligence/snapshots`

### 8.5 添加对标账号

`POST /api/projects/:projectId/accounts/:accountId/intelligence/competitors`

用途：

- 手动录入或通过 URL 添加对标账号

### 8.6 对标账号列表

`GET /api/projects/:projectId/accounts/:accountId/intelligence/competitors`

### 8.7 确认或拒绝对标账号

`POST /api/projects/:projectId/accounts/:accountId/intelligence/competitors/:competitorId/confirm`

`POST /api/projects/:projectId/accounts/:accountId/intelligence/competitors/:competitorId/reject`

### 8.8 生成账号诊断

`POST /api/projects/:projectId/accounts/:accountId/intelligence/analyze`

用途：

- 读取项目、品牌画像、账号快照、内容样本、对标账号
- 调用 AI 生成结构化诊断报告
- 写入 `AccountAnalysisRun`

### 8.9 生成运营方案

`POST /api/projects/:projectId/accounts/:accountId/intelligence/operation-plan`

用途：

- 根据分析报告生成 30 天运营方案
- 写入 `OperationPlan` 和 `OperationPlanItem`

### 8.10 获取分析历史

`GET /api/projects/:projectId/accounts/:accountId/intelligence/runs`

### 8.11 获取运营方案

`GET /api/projects/:projectId/accounts/:accountId/intelligence/operation-plans`

---

## 9. DTO 设计建议

### 9.1 ResolveAccountUrlDto

- `url`
- `createAccount?`
- `accountName?`

### 9.2 SyncAccountDto

- `mode?`
- `force?`
- `authTokenId?`

### 9.3 CreateAccountSnapshotDto

- `accountName?`
- `handle?`
- `profileUrl?`
- `avatarUrl?`
- `bio?`
- `followerCount?`
- `followingCount?`
- `contentCount?`
- `avgEngagement?`
- `rawData?`

### 9.4 CreateCompetitorAccountDto

- `url?`
- `platform?`
- `accountName?`
- `profileUrl?`
- `handle?`
- `reason?`

### 9.5 AnalyzeAccountDto

- `snapshotId?`
- `competitorIds?`
- `analysisScope?`
- `extraInstructions?`

### 9.6 GenerateOperationPlanDto

- `analysisRunId?`
- `periodDays?`
- `objective?`
- `extraInstructions?`

---

## 10. AI 分析设计

### 10.1 Prompt 模板

建议新增 Prompt 模板：

- `account_profile_diagnosis_v1`
- `competitor_benchmark_analysis_v1`
- `account_gap_analysis_v1`
- `account_operation_plan_30d_v1`

### 10.2 AI 输入上下文

AI 输入应包含：

- 项目基础信息
- 品牌画像
- 当前账号基础信息
- 当前账号快照
- 当前账号近期内容样本
- 对标账号列表
- 对标账号内容样本
- 用户补充说明

### 10.3 AI 输出结构

建议结构：

```json
{
  "summary": "账号整体诊断摘要",
  "profileDiagnosis": {
    "positioning": "账号定位判断",
    "audience": "受众判断",
    "conversion": "转化路径判断"
  },
  "contentDiagnosis": {
    "contentPillars": ["内容栏目"],
    "strengths": ["优势"],
    "weaknesses": ["不足"]
  },
  "competitorBenchmark": {
    "findings": ["对标发现"],
    "patterns": ["可借鉴模式"]
  },
  "gapAnalysis": {
    "criticalGaps": ["关键差距"],
    "quickWins": ["短期优化点"]
  },
  "operationPlan": {
    "strategy": "整体策略",
    "cadence": "发布节奏",
    "contentDirections": ["内容方向"],
    "actions": [
      {
        "title": "行动项",
        "priority": "high",
        "dueDay": 7
      }
    ],
    "metrics": ["目标指标"]
  }
}
```

### 10.4 AI 约束

- 不允许直接编造平台后台数据
- 缺失数据必须明确标记为“未获取”
- 对标结论必须说明依据
- 运营方案必须输出可执行动作，不只输出泛泛建议
- 每次 AI 调用必须写入 `AiCallLog`

---

## 11. 前端页面设计

建议新增页面：

```text
/projects/[id]/accounts/[accountId]/intelligence
```

也可以在项目详情的账号卡片上增加入口：

```text
账号 -> 智能分析
```

### 11.1 页面结构

页面分 6 个区域：

- 账号地址输入区
- 当前账号资料区
- 数据快照区
- 对标账号区
- 分析报告区
- 运营方案区

### 11.2 账号地址输入区

字段：

- `账号主页地址`
- `平台识别结果`
- `创建 / 绑定账号` 按钮
- `同步基础信息` 按钮

状态：

- `待解析`
- `解析成功`
- `需要授权`
- `需要人工补录`
- `同步失败`

### 11.3 当前账号资料区

展示：

- 头像
- 昵称
- 平台
- 主页链接
- 粉丝数
- 作品数
- 简介
- 最近同步时间

缺失数据要展示为“未获取”，不要展示为 0，避免误导。

### 11.4 数据快照区

展示：

- 快照时间
- 数据来源
- 粉丝数
- 内容数
- 平均互动
- 采集状态

支持：

- 查看快照
- 手动新增快照
- 选择快照参与分析

### 11.5 对标账号区

MVP 支持：

- 手动添加对标账号 URL
- 手动编辑对标理由
- 确认 / 拒绝候选对标账号
- 最少建议 3 个，最多建议 10 个

### 11.6 分析报告区

展示：

- 基础诊断
- 内容诊断
- 对标分析
- 当前不足
- 快速优化建议

### 11.7 运营方案区

展示：

- 30 天目标
- 内容栏目
- 发布节奏
- 每周行动项
- 指标目标
- 复盘节点

后续可与 `ContentTaskModule` 联动，一键把运营方案行动项转成内容任务。

---

## 12. 与现有模块的关系

### 12.1 ProjectModule

- 所有分析必须归属到项目
- 项目行业、描述、目标客户、主推产品会进入 AI 上下文

### 12.2 BrandProfileModule

- 品牌画像是账号定位和运营方案的核心上下文
- 如果品牌画像为空，前端应提示先补全品牌画像

### 12.3 SocialAccountModule

- `AccountIntelligenceModule` 不替代账号管理
- 它只负责账号智能分析
- 账号基础 CRUD 仍由 `SocialAccountModule` 负责

### 12.4 ContentTaskModule

- 运营方案后续可转成内容任务
- 例如“每周 3 条短视频”可生成多条 `ContentTask`

### 12.5 CalendarModule

- 运营方案里的发布节奏后续可转成 `CalendarItem`

### 12.6 AIGatewayModule

- 账号诊断、对标分析、运营方案全部走 AI Gateway
- 不允许在本模块直接调用模型 API

---

## 13. 平台 Connector 设计

### 13.1 Connector 能力声明

```ts
type PlatformCapability = {
  resolveUrl: boolean;
  fetchProfile: boolean;
  fetchRecentContents: boolean;
  fetchInsights: boolean;
  searchCompetitors: boolean;
  requiresOAuth: boolean;
  requiresBusinessAccount: boolean;
  supportsManualFallback: boolean;
};
```

### 13.2 Connector 返回标准结构

```ts
type AccountProfileResult = {
  status: 'success' | 'partial' | 'failed';
  source: 'official_api' | 'manual' | 'public_page' | 'third_party';
  profile: {
    accountName?: string;
    handle?: string;
    profileUrl?: string;
    avatarUrl?: string;
    bio?: string;
    followerCount?: number;
    followingCount?: number;
    contentCount?: number;
    verified?: boolean;
  };
  rawData?: unknown;
  warnings?: string[];
  errorMessage?: string;
};
```

### 13.3 MVP Connector 实现建议

MVP 先实现：

- `BaseConnector`
- `ManualConnector`
- `UrlResolverConnector`
- `TikTokConnector` 框架
- `DouyinConnector` 框架
- `XConnector` 框架

实际 API token 未配置时，connector 返回：

```json
{
  "status": "partial",
  "warnings": ["当前平台未配置官方 API 凭证，请手动补录账号数据"]
}
```

---

## 14. 实施顺序

### 阶段 1：数据模型和基础 API

- 扩展或暂存 `SocialAccount.extra`
- 新增 `SocialAccountSnapshot`
- 新增 `CompetitorAccount`
- 新增 `AccountAnalysisRun`
- 新增 `OperationPlan`
- 新增 `OperationPlanItem`
- 实现 URL 解析接口
- 实现手动快照接口
- 实现对标账号 CRUD

### 阶段 2：前端账号智能分析页

- 新增账号智能分析入口
- 新增账号 URL 输入区
- 新增账号资料卡
- 新增手动快照表单
- 新增对标账号管理
- 新增分析报告展示
- 新增运营方案展示

### 阶段 3：AI 分析链路

- 新增 Prompt 模板
- 实现账号诊断
- 实现对标分析
- 实现不足分析
- 实现 30 天运营方案
- 写入 `AiCallLog`

### 阶段 4：平台接入

- 先实现 TikTok / X 这类官方文档相对清晰的平台
- 抖音走 OAuth 授权后再逐步接入
- 小红书、知乎、微博先保持人工补录
- Instagram / Facebook 需要 business / creator / Page 权限后再接入洞察

### 阶段 5：与内容生产联动

- 运营方案行动项转 `ContentTask`
- 发布节奏转 `CalendarItem`
- 分析报告中的内容栏目进入任务创建模板

---

## 15. 验收标准

### 15.1 后端验收

- 能解析常见平台账号 URL
- 能创建或绑定 `SocialAccount`
- 能保存账号快照
- 能保存对标账号
- 能发起账号分析任务
- 能保存 AI 分析结果
- 能生成并保存运营方案
- 平台 API 不可用时不阻断手动流程

### 15.2 前端验收

- 能从账号管理进入智能分析页
- 能输入账号 URL 并识别平台
- 能看到账号基础资料
- 能手动补录数据快照
- 能维护对标账号
- 能点击生成分析报告
- 能看到结构化运营方案
- 缺失数据有明确提示

### 15.3 数据验收

- `social_accounts` 有账号记录
- `social_account_snapshots` 有快照记录
- `competitor_accounts` 有对标账号记录
- `account_analysis_runs` 有分析任务记录
- `operation_plans` 有运营方案记录
- `operation_plan_items` 有行动项记录
- `ai_call_logs` 有 AI 调用记录

---

## 16. 风险与应对

### 16.1 平台 API 权限不稳定

应对：

- 通过 connector capability 控制可用能力
- 前端展示“需要授权 / 需要人工补录”
- 不把平台 API 成功作为 MVP 主流程前提

### 16.2 自动对标账号不准确

应对：

- MVP 必须人工确认对标账号
- AI 推荐只作为候选
- 分析报告必须显示对标依据

### 16.3 AI 输出泛泛而谈

应对：

- Prompt 强制输出结构化 JSON
- 强制输出具体行动项、优先级和时间
- 报告中必须区分“数据依据”和“推断”

### 16.4 合规风险

应对：

- 优先官方 API 和用户授权
- 手动补录作为主要 fallback
- 不设计绕过平台限制的采集能力
- 记录数据来源和采集状态

---

## 17. 官方能力参考

以下链接用于后续实现 connector 时核对权限和能力。平台政策变化较快，开发前需要重新确认。

- TikTok Display API：`https://developers.tiktok.com/doc/display-api-overview/`
- X API：`https://docs.x.com/x-api`
- X Search Posts：`https://docs.x.com/x-api/posts/search/introduction`
- 抖音获取用户公开信息：`https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/account-permission/get-account-open-info`
- 抖音粉丝数据：`https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/account-management/fans-portrait-data/get-user-fans-data`
- Instagram Insights 说明：`https://www.facebook.com/help/instagram/788388387972460`
- Facebook Page Insights 说明：`https://www.facebook.com/help/268680253165747`
- 小红书小程序开放平台：`https://miniapp.xiaohongshu.com/`
- 小红书 Ark 开放平台说明：`https://school.xiaohongshu.com/en/open/quick-start/introduction.html`
- 微博开放平台：`https://open.weibo.com/`

---

## 18. 结论

`AccountIntelligenceModule` 的 MVP 不应追求“一次输入账号地址就自动拿到所有平台完整数据”。更可落地的方式是先把以下闭环跑通：

```text
账号 URL 解析
-> 账号档案建立
-> 数据快照保存
-> 对标账号维护
-> AI 诊断分析
-> 30 天运营方案
```

这个设计既能满足用户“只输入账号地址开始分析”的产品体验，也能规避不同平台 API 权限差异带来的开发风险。

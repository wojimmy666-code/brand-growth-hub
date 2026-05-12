# AI 品牌增长操作系统 MVP 阶段开发计划

> 文档类型：MVP 开发执行计划  
> 适用对象：产品负责人、开发者、后续 AI 编码助手、测试与部署人员  
> 关联文档：`05_MVP项目规划与设计.md`  
> 核心目标：把 MVP 从设计拆解为可执行、可排期、可验收的开发任务

---

## 1. 开发目标

MVP 阶段要交付一个可本地运行、可部署、可演示完整业务闭环的后台系统。

完整闭环如下：

```text
管理员登录
  -> 创建项目
  -> 录入品牌资料
  -> 添加平台账号
  -> 上传素材
  -> AI 生成内容选题
  -> 创建内容任务
  -> AI 生成文案 / 脚本 / 分镜 / 提示词
  -> 人工编辑内容版本
  -> 加入内容日历
  -> 标记人工发布
  -> 手动录入数据
  -> AI 生成复盘建议
```

MVP 的技术交付目标：

1. 建立 Next.js + NestJS + Prisma + PostgreSQL 的模块化单体基础。
2. 跑通 AI Gateway + PromptTemplate + ModelAdapter + AICallLog 链路。
3. 建立项目、品牌资料、账号、素材、内容任务、内容版本、日历、指标、复盘等核心表和 API。
4. 建立浅色高级 SaaS 后台 UI 基础布局。
5. 为后续多用户、成本中心、模型路由、Agent 工作流预留字段和服务边界。

---

## 2. MVP 范围边界

### 2.1 本阶段必须做

```text
单管理员登录
项目 CRUD
品牌资料编辑
平台账号管理
素材上传和管理
Prompt 模板加载和管理
AI Gateway
OpenAI-compatible 模型适配器
AI 调用日志
内容策划
内容任务管理
内容版本管理
内容日历
手动数据录入
AI 数据复盘
首页工作台
系统设置基础页
基础部署配置
```

### 2.2 本阶段明确不做

```text
复杂 RBAC
多组织 SaaS
AI 成本中心完整统计
项目预算控制
模型自动路由
自动发布到平台
自动抓取平台数据
AI 图片生成
AI 视频生成
Agent 编排
复杂审批流
Kubernetes
```

### 2.3 只做预留的能力

```text
organization_id / tenant_id 字段预留
created_by / updated_by 字段预留
approval_status 字段预留
publish_status 字段预留
provider / model_name 字段预留
estimated_cost / actual_cost 字段预留
PermissionGuard 空实现或简单通过
队列任务结构预留
模型配置页面入口预留
成本中心入口预留
```

---

## 3. 开发节奏建议

### 3.1 推荐周期

MVP 建议按 8 周开发。

如果只有 1 名开发者加 AI 辅助，建议按 8-10 周。

如果有前后端各 1 人，可压缩到 6-8 周。

| 周期 | 阶段 | 目标 |
|---|---|---|
| 第 1 周 | 工程基础 | 项目可启动、数据库可用、登录可用 |
| 第 2 周 | 项目资料 | 项目、品牌资料、账号、素材基础模块 |
| 第 3 周 | AI 基础 | Prompt、AI Gateway、模型适配器、调用日志 |
| 第 4 周 | 内容任务 | 内容任务、内容版本、AI 内容生成 |
| 第 5 周 | 内容工作台 | 内容列表、详情页、编辑器、状态流转 |
| 第 6 周 | 日历与复盘 | 内容日历、数据录入、AI 复盘 |
| 第 7 周 | 首页与体验 | 工作台、筛选、空状态、错误处理 |
| 第 8 周 | 测试与交付 | 联调、验收、部署、演示数据 |

### 3.2 里程碑

| 里程碑 | 时间 | 交付物 |
|---|---|---|
| M1 | 第 1 周结束 | 可登录的空后台 + 数据库 schema |
| M2 | 第 2 周结束 | 项目资料闭环 |
| M3 | 第 3 周结束 | AI Gateway 可调用并记录日志 |
| M4 | 第 5 周结束 | 内容生成和版本管理闭环 |
| M5 | 第 6 周结束 | 发布、数据、复盘闭环 |
| M6 | 第 8 周结束 | MVP 可演示、可部署、可继续迭代 |

---

## 4. 阶段 0：开发准备

### 4.1 目标

明确开发环境、技术栈、仓库结构和基础规范。

### 4.2 任务清单

| 编号 | 任务 | 输出 |
|---|---|---|
| 0.1 | 确认技术栈 | Next.js、NestJS、Prisma、PostgreSQL、Tailwind |
| 0.2 | 确认目录结构 | `apps/web`、`apps/api`、`packages/shared` |
| 0.3 | 建立环境变量模板 | `.env.example` |
| 0.4 | 建立开发脚本 | `dev`、`build`、`lint`、`typecheck` |
| 0.5 | 建立代码规范 | TypeScript strict、格式化、基础 lint |
| 0.6 | 准备数据库 | PostgreSQL 本地连接 |

### 4.3 完成标准

```text
开发者可以按 README 启动 web 和 api
数据库连接正常
环境变量不进入 Git
```

---

## 5. 阶段 1：工程基础与认证

### 5.1 目标

系统可启动、可登录、可访问受保护后台。

### 5.2 后端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 1.1 | 初始化 NestJS API | 建立模块化单体骨架 |
| 1.2 | 接入 Prisma | 初始化 Prisma Client 和迁移流程 |
| 1.3 | 创建 users 表 | 单管理员账号 |
| 1.4 | 管理员 seed | 初始化默认管理员 |
| 1.5 | 实现 AuthModule | login、me、logout |
| 1.6 | 实现 JwtAuthGuard | 保护 API |
| 1.7 | 实现统一响应格式 | `ApiResponse<T>` |
| 1.8 | 实现统一异常处理 | 规范错误码 |

### 5.3 前端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 1.9 | 初始化 Next.js Web | App Router |
| 1.10 | 接入 Tailwind | 建立主题变量 |
| 1.11 | 建立 AppLayout | 顶部导航 / 侧边导航二选一 |
| 1.12 | 登录页 | 表单、错误提示、登录态保存 |
| 1.13 | 路由保护 | 未登录跳转 `/login` |
| 1.14 | API client | 统一请求、Token 注入、错误处理 |

### 5.4 完成标准

```text
管理员可以登录
登录后进入 /dashboard
未登录访问后台会跳转 /login
所有受保护 API 需要 JWT
密码加密存储
```

---

## 6. 阶段 2：项目资料基础模块

### 6.1 目标

完成 AI 内容生成所需的项目上下文资料。

### 6.2 数据表

```text
projects
brand_profiles
social_accounts
assets
```

### 6.3 后端任务

| 编号 | 任务 | API |
|---|---|---|
| 2.1 | ProjectModule | `/api/projects` |
| 2.2 | BrandProfileModule | `/api/projects/:projectId/brand-profile` |
| 2.3 | SocialAccountModule | `/api/projects/:projectId/accounts` |
| 2.4 | StorageModule | StorageService + LocalStorageAdapter |
| 2.5 | AssetModule | `/api/projects/:projectId/assets` |
| 2.6 | 文件上传限制 | 类型、大小、路径安全 |
| 2.7 | 项目上下文查询服务 | 为 AI Gateway 提供上下文 |

### 6.4 前端任务

| 编号 | 页面 | 说明 |
|---|---|---|
| 2.8 | `/projects` | 项目列表、创建入口 |
| 2.9 | `/projects/new` | 项目创建表单 |
| 2.10 | `/projects/[id]` | 项目详情和快捷入口 |
| 2.11 | `/projects/[id]/brand-profile` | 品牌资料分区表单 |
| 2.12 | `/projects/[id]/accounts` | 账号列表和编辑 |
| 2.13 | `/projects/[id]/assets` | 上传区、素材网格、标签筛选 |
| 2.14 | ProjectSelector | 全局项目选择 |

### 6.5 完成标准

```text
可以创建多个项目
每个项目可以保存品牌资料
每个项目可以添加多个平台账号
可以上传素材并保存元数据
项目详情页可以看到资料完整度
```

---

## 7. 阶段 3：Prompt 与 AI Gateway

### 7.1 目标

建立统一 AI 调用链路，禁止业务模块直接调用模型 API。

### 7.2 数据表

```text
prompt_templates
ai_call_logs
```

### 7.3 后端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 3.1 | PromptTemplateModule | 模板 CRUD 或内置模板加载 |
| 3.2 | Prompt seed | 初始化 7 个 MVP 模板 |
| 3.3 | AIRequest / AIResponse | 共享类型定义 |
| 3.4 | ModelAdapter 接口 | 抽象模型调用 |
| 3.5 | OpenAICompatibleAdapter | 支持 OpenAI-compatible API |
| 3.6 | AIGatewayService | 模板渲染、上下文拼接、模型调用 |
| 3.7 | AICallLogService | 记录 request_id、模型、token、成本字段 |
| 3.8 | JSON 输出解析 | 解析失败时保留原始输出 |
| 3.9 | AI 错误处理 | provider 错误、超时、解析失败 |

### 7.4 前端任务

| 编号 | 页面 | 说明 |
|---|---|---|
| 3.10 | `/prompts` | Prompt 模板列表 |
| 3.11 | Prompt 编辑弹窗 / 页面 | system prompt、user template、schema |
| 3.12 | AI 调用调试入口 | 可选，仅开发期使用 |
| 3.13 | AI 调用错误提示组件 | 前端统一展示 |

### 7.5 必备 Prompt

```text
content_plan_v1
xiaohongshu_copy_v1
douyin_script_v1
video_storyboard_v1
image_prompt_v1
video_prompt_v1
content_review_v1
```

### 7.6 完成标准

```text
AI 调用必须经过 AIGatewayService
Prompt 不写死在内容业务服务中
每次 AI 调用写入 ai_call_logs
模型 API Key 只存在服务端环境变量
JSON 解析失败时仍能保存原始输出
```

---

## 8. 阶段 4：内容任务与内容生成

### 8.1 目标

完成 MVP 最核心的内容生产能力。

### 8.2 数据表

```text
content_tasks
content_versions
```

### 8.3 后端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 4.1 | ContentTaskModule | 内容任务 CRUD |
| 4.2 | ContentVersionModule | 版本创建、当前版本切换 |
| 4.3 | 内容策划接口 | AI 生成选题和一周计划 |
| 4.4 | 创建任务接口 | 从选题保存为任务 |
| 4.5 | 内容生成接口 | 文案、脚本、分镜、提示词 |
| 4.6 | 人工编辑保存 | 保存为 `human_edited` 版本 |
| 4.7 | 最终版保存 | 保存为 `final` 版本 |
| 4.8 | 状态流转 | draft -> generated -> editing -> ready |

### 8.4 前端任务

| 编号 | 页面 | 说明 |
|---|---|---|
| 4.9 | `/content` | 内容任务列表 |
| 4.10 | `/content/new` | 新建任务和 AI 选题 |
| 4.11 | `/content/[id]` | 内容任务详情 |
| 4.12 | AiGeneratePanel | 生成文案 / 脚本 / 分镜 / 提示词 |
| 4.13 | ContentEditor | 当前版本编辑区 |
| 4.14 | VersionHistory | 版本记录和切换 |
| 4.15 | StatusActions | 状态流转按钮 |

### 8.5 内容任务详情页要求

详情页必须包含：

```text
任务基础信息
项目资料摘要
账号信息摘要
内容目标
AI 生成面板
当前内容版本
版本记录
计划发布时间
发布状态
数据录入入口
复盘建议入口
```

### 8.6 完成标准

```text
可以从 AI 选题创建内容任务
可以为内容任务生成小红书文案
可以为内容任务生成抖音脚本
可以生成分镜和图片 / 视频提示词
AI 生成结果自动保存为 content_versions
人工编辑不会覆盖 AI 原始版本
可以设置最终版本
```

---

## 9. 阶段 5：内容日历、数据录入与 AI 复盘

### 9.1 目标

完成发布后闭环。

### 9.2 数据表

```text
calendar_items
content_metrics
content_reviews
```

### 9.3 后端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 5.1 | CalendarModule | 日历 CRUD |
| 5.2 | 周视图查询 | 按日期范围、项目、平台筛选 |
| 5.3 | 发布状态更新 | scheduled、published |
| 5.4 | MetricModule | 手动指标录入 |
| 5.5 | ReviewModule | AI 数据复盘 |
| 5.6 | 复盘结果保存 | 保存 summary、reason、suggestions |
| 5.7 | 从复盘创建任务 | 可选，但建议实现 |

### 9.4 前端任务

| 编号 | 页面 / 组件 | 说明 |
|---|---|---|
| 5.8 | `/calendar` | 周视图内容日历 |
| 5.9 | CalendarItemCard | 展示任务、平台、状态 |
| 5.10 | ScheduleEditor | 设置计划发布时间 |
| 5.11 | MetricForm | 数据录入表单 |
| 5.12 | ReviewPanel | AI 复盘展示 |
| 5.13 | CreateTaskFromReview | 从建议创建新任务 |

### 9.5 完成标准

```text
内容任务可以加入日历
内容任务可以标记已发布
发布后可以录入指标
AI 可以基于内容和指标生成复盘
复盘结果可持久化
```

---

## 10. 阶段 6：首页工作台与体验完善

### 10.1 目标

把分散模块收敛到一个清晰的运营工作台。

### 10.2 后端任务

| 编号 | 任务 | 说明 |
|---|---|---|
| 6.1 | DashboardSummary API | 汇总任务、发布、待复盘 |
| 6.2 | ProjectMatrix API | 项目、账号数、任务数 |
| 6.3 | RecentAI API | 最近 AI 调用 / 生成 |
| 6.4 | RecentReview API | 最近复盘建议 |
| 6.5 | WeekCalendar API | 首页本周日历 |

### 10.3 前端任务

| 编号 | 组件 | 说明 |
|---|---|---|
| 6.6 | DashboardTitle | 标题、项目选择、创建任务按钮 |
| 6.7 | KpiOverviewCard | 本周概览 |
| 6.8 | AiReservedCostCard | 成本中心预留 |
| 6.9 | ProjectMatrix | 项目快速切换 |
| 6.10 | ContentPipeline | 内容生产流水线 |
| 6.11 | RecentAiGenerations | 最近生成 |
| 6.12 | RecentReviews | 最近复盘 |
| 6.13 | WeeklyCalendar | 本周内容日历 |

### 10.4 UI 完善任务

```text
空状态
加载状态
错误状态
表单校验提示
Toast 提示
确认弹窗
列表筛选
分页
移动端基础适配
```

### 10.5 完成标准

```text
首页可以说明系统当前运营状态
用户可以从首页进入核心任务
项目切换能影响首页数据
主要页面有空状态和错误提示
```

---

## 11. 阶段 7：测试、部署与交付

### 11.1 目标

让 MVP 可稳定演示、可部署、可继续迭代。

### 11.2 测试任务

| 编号 | 类型 | 重点 |
|---|---|---|
| 7.1 | API 测试 | Auth、Project、Content、AI、Metric |
| 7.2 | 前端流程测试 | 登录到复盘完整闭环 |
| 7.3 | AI 异常测试 | 超时、解析失败、API Key 缺失 |
| 7.4 | 文件上传测试 | 类型限制、大小限制、删除 |
| 7.5 | 数据一致性测试 | content_task、version、calendar、metric |
| 7.6 | 权限占位测试 | 未登录不可访问 |

### 11.3 部署任务

```text
Dockerfile for web
Dockerfile for api
docker-compose.yml
PostgreSQL service
Redis service 预留
uploads volume
Nginx 反向代理可选
.env.example
部署 README
```

### 11.4 演示数据

至少准备以下 seed 数据：

```text
管理员账号
2 个项目
每个项目 1 份品牌资料
每个项目 2 个平台账号
每个项目 3 个素材
5 条内容任务
3 条内容版本
1 周内容日历
2 条指标记录
2 条 AI 复盘记录
```

### 11.5 完成标准

```text
新环境可以按文档启动
演示账号可登录
完整业务闭环可演示
关键错误有明确提示
README 能指导后续开发者继续工作
```

---

## 12. 模块依赖关系

```text
Auth
  -> 所有后台页面和 API

Project
  -> BrandProfile
  -> SocialAccount
  -> Asset
  -> ContentTask
  -> Calendar
  -> AICallLog

PromptTemplate
  -> AIGateway
  -> ContentPlan
  -> ContentGeneration
  -> ContentReview

StorageService
  -> Asset

ContentTask
  -> ContentVersion
  -> CalendarItem
  -> ContentMetric
  -> ContentReview
```

开发时必须先完成上游依赖，再开发下游模块。

---

## 13. P0 / P1 / P2 优先级

### 13.1 P0：不做无法完成 MVP

```text
Auth
Project
BrandProfile
PromptTemplate
AIGateway
AICallLog
ContentTask
ContentVersion
AI 内容生成
内容详情页
```

### 13.2 P1：主链路需要

```text
SocialAccount
Asset
StorageService
Calendar
Metric
Review
Dashboard
筛选和分页
空状态和错误状态
```

### 13.3 P2：可后置但建议有

```text
Prompt 可视化高级编辑
AI 调用日志页面
模型配置占位页
成本中心占位页
月视图日历
基础图表
从复盘一键创建任务
```

---

## 14. 每日开发工作流

### 14.1 推荐流程

```text
1. 选择一个明确模块或页面
2. 确认数据表和 API
3. 先实现后端 schema / service / controller
4. 写基础校验和错误处理
5. 前端接入真实 API
6. 自测主路径
7. 补空状态、错误状态
8. 更新文档或任务状态
```

### 14.2 禁止事项

```text
不要前端长期使用写死 mock 数据
不要业务模块直接调用模型 SDK
不要把 Prompt 写死在 ContentService
不要绕过 StorageService 上传文件
不要让内容生成结果只存在前端状态
不要为了 MVP 删除未来扩展字段
```

---

## 15. 验收标准

### 15.1 主流程验收

```text
[ ] 管理员登录
[ ] 创建项目
[ ] 编辑品牌资料
[ ] 添加平台账号
[ ] 上传素材
[ ] AI 生成内容选题
[ ] 选题保存为内容任务
[ ] AI 生成小红书文案
[ ] AI 生成抖音脚本
[ ] AI 生成分镜
[ ] AI 生成图片 / 视频提示词
[ ] 人工编辑内容
[ ] 保存最终版本
[ ] 加入内容日历
[ ] 标记已发布
[ ] 手动录入数据
[ ] AI 生成复盘建议
```

### 15.2 架构验收

```text
[ ] 所有 AI 调用经过 AIGatewayService
[ ] 所有 AI 调用写入 ai_call_logs
[ ] Prompt 通过 PromptTemplateService 加载
[ ] 文件通过 StorageService 上传
[ ] 核心表存在 project_id
[ ] 内容生成结果保存到 content_versions
[ ] 预留 created_by / updated_by
[ ] 预留 approval_status / publish_status
[ ] 预留 provider / model_name / cost 字段
```

### 15.3 UI 验收

```text
[ ] 使用浅色高级 SaaS 风格
[ ] 首页信息结构清晰
[ ] 内容详情页支持生成、版本、编辑、发布、数据、复盘
[ ] 表单校验清晰
[ ] 列表有筛选和空状态
[ ] 主要操作有成功和失败提示
[ ] 移动端可基本查看和操作
```

---

## 16. 风险控制

### 16.1 AI 返回格式不稳定

处理方式：

```text
强制 JSON 输出
服务端做 parse fallback
保存 ai_raw_output
前端允许人工编辑
```

### 16.2 开发范围膨胀

处理方式：

```text
按 P0 / P1 / P2 执行
成本中心、Agent、自动发布只保留入口和字段
每周只验收当前阶段闭环
```

### 16.3 品牌资料不足导致 AI 生成质量差

处理方式：

```text
品牌资料完整度提示
生成前提示缺失字段
允许填写补充要求
素材描述纳入上下文
```

### 16.4 文件存储后续迁移困难

处理方式：

```text
从第一版就使用 StorageService
业务只保存 storage_key 和 file_url
本地、OSS、S3 使用 Adapter 切换
```

### 16.5 内容版本混乱

处理方式：

```text
AI 生成、人工编辑、最终版分开记录
同一任务只允许一个 is_current 版本
版本切换有明确操作
```

---

## 17. 交付物清单

MVP 阶段最终应交付：

```text
可运行源码
数据库 schema 和 migration
seed 数据
.env.example
README
部署说明
API 基础说明
MVP 演示账号
MVP 演示数据
核心业务流程验收记录
```

---

## 18. 后续迭代入口

MVP 完成后，按以下顺序继续：

```text
1. AI 调用日志页面
2. AI 成本统计和模型价格表
3. 多用户和 RBAC
4. 项目预算和成本预警
5. 异步队列和 Worker
6. Agent 配置和工作流
7. 图片生成
8. 视频生成
9. 自动发布
10. 数据自动回流和 ROI 分析
```

---

## 19. 给后续开发 AI 的执行提示

```text
优先完成可运行闭环，不要先做高级功能。
每个模块先后端数据和 API，再接前端页面。
所有 AI 能力必须走 AIGatewayService。
所有 Prompt 必须走 PromptTemplateService。
所有文件必须走 StorageService。
所有内容生成结果必须保存到 content_versions。
所有核心数据必须能通过 project_id 查询。
任何新增能力都不能破坏 MVP 主链路。
```


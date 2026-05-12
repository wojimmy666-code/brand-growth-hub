# ContentTaskModule 设计文档

> 目的：定义 MVP 阶段“内容任务”模块的业务边界、数据结构、API、页面结构和实现顺序，作为后续开发的直接依据。

## 1. 模块定位

`ContentTaskModule` 是 MVP 阶段从“项目资料管理”进入“内容生产管理”的核心模块。

它负责把一个项目下的内容工作，从“想法”变成“可执行任务”，再到“生成结果、人工编辑、发布准备、数据回收”的闭环。

它不是单纯的内容列表，而是内容生产流程的主入口。

---

## 2. 设计思路

### 2.1 核心原则

- 所有内容任务必须归属到 `projectId`
- 内容任务可以可选关联 `accountId`
- AI 生成结果要保留版本
- 人工编辑结果要可追踪
- 发布计划要可回收
- 指标要和任务一一对应

### 2.2 模块边界

`ContentTaskModule` 负责：

- 内容任务创建
- 内容任务编辑
- 内容任务状态流转
- 内容任务版本管理
- AI 生成结果挂载
- 发布准备信息保存

`ContentTaskModule` 不负责：

- 素材上传本身
- 复杂排期系统
- 自动发布
- 多人审批流
- 复杂统计报表

---

## 3. 现有数据基础

当前 Prisma schema 已经预留了内容任务相关表：

- `ContentTask`
- `ContentVersion`
- `CalendarItem`
- `ContentMetric`
- `AiCallLog`

这意味着本阶段不需要重新设计表结构，可以先围绕已有模型直接实现模块。

---

## 4. MVP 范围

### 4.1 本阶段必须做

- 内容任务列表
- 内容任务详情
- 内容任务创建
- 内容任务编辑
- 内容任务状态流转
- 内容任务版本查看
- AI 生成结果写入
- 与品牌画像、账号联动

### 4.2 本阶段暂不做

- 自动发布
- 复杂审批流
- 团队协作分配
- 内容日历完整拖拽
- 详细数据分析看板

---

## 5. 数据模型设计

### 5.1 ContentTask 角色

`ContentTask` 是模块主表，表示一个内容生产任务。

### 5.2 关键字段说明

结合当前 schema，建议 MVP 优先使用以下字段：

- `id`
- `projectId`
- `accountId`
- `platform`
- `contentType`
- `contentGoal`
- `title`
- `topic`
- `targetAudience`
- `requirement`
- `status`
- `publishStatus`
- `approvalStatus`
- `plannedPublishAt`
- `publishedAt`
- `score`
- `extra`
- `createdBy`
- `updatedBy`
- `createdAt`
- `updatedAt`

### 5.3 字段使用建议

#### 主业务字段

- `title`
  - 任务标题
  - 例如“打造一条小红书种草笔记”
- `platform`
  - 平台
  - 例如 `xiaohongshu`、`douyin`、`wechat`
- `contentType`
  - 内容类型
  - 例如 `post`、`video`、`script`、`carousel`
- `contentGoal`
  - 内容目标
  - 例如 `brand_awareness`、`lead_generation`、`conversion`
- `topic`
  - 内容主题
  - 例如“秋季护肤”
- `targetAudience`
  - 目标人群
  - 用于 AI 生成和人工校对
- `requirement`
  - 任务要求
  - 例如字数、风格、禁用词、转化要求

#### 流程字段

- `status`
  - 任务内部状态
- `publishStatus`
  - 发布状态
- `approvalStatus`
  - 审批状态
- `plannedPublishAt`
  - 计划发布时间
- `publishedAt`
  - 实际发布时间

#### 扩展字段

- `score`
  - 人工评分或内容质量评分
- `extra`
  - 预留结构化扩展数据

---

## 6. 状态设计

### 6.1 status

建议 MVP 先保持简单：

- `draft`
- `in_progress`
- `reviewing`
- `done`
- `archived`

### 6.2 publishStatus

- `not_published`
- `scheduled`
- `published`
- `failed`

### 6.3 approvalStatus

- `not_required`
- `pending`
- `approved`
- `rejected`

### 6.4 推荐流转

```text
draft -> in_progress -> reviewing -> done
```

发布状态可独立演进：

```text
not_published -> scheduled -> published
```

审批状态可独立演进：

```text
not_required -> pending -> approved / rejected
```

这样设计的好处是：

- 内容生产状态和发布状态解耦
- 适合后续接人工审核和自动发布
- 不会把一个状态字段做得过重

---

## 7. 版本设计

### 7.1 ContentVersion 作用

`ContentVersion` 用于记录内容任务的不同版本。

### 7.2 版本原则

- AI 生成结果生成一个版本
- 人工编辑后再生成一个版本
- 当前版本通过 `isCurrent` 标记
- 历史版本保留

### 7.3 MVP 建议保留的版本内容

- `title`
- `body`
- `script`
- `storyboard`
- `imagePrompts`
- `videoPrompts`
- `hashtags`
- `cta`
- `aiRawOutput`
- `humanEditedOutput`

---

## 8. 模块职责

### 8.1 后端职责

- 提供内容任务 CRUD
- 提供状态流转接口
- 提供版本查看接口
- 提供 AI 生成写入接口
- 提供与项目 / 账号的关联查询

### 8.2 前端职责

- 内容任务列表页
- 内容任务详情页
- 内容任务创建抽屉
- 内容任务编辑抽屉
- 版本预览面板
- 状态修改入口

---

## 9. API 设计

### 9.1 项目下内容任务列表

- `GET /api/projects/:projectId/content-tasks`

用途：

- 获取某个项目下的内容任务列表
- 支持状态、平台、内容类型、关键词筛选

### 9.2 内容任务详情

- `GET /api/projects/:projectId/content-tasks/:taskId`

用途：

- 获取任务详情
- 同时返回当前版本、历史版本、关联账号、日历项摘要

### 9.3 创建内容任务

- `POST /api/projects/:projectId/content-tasks`

用途：

- 创建一个新的内容任务

### 9.4 更新内容任务

- `PATCH /api/projects/:projectId/content-tasks/:taskId`

用途：

- 修改任务标题、主题、要求、账号、发布时间等信息

### 9.5 状态流转

- `POST /api/projects/:projectId/content-tasks/:taskId/status`

用途：

- 修改任务状态
- 适合前端做状态按钮

### 9.6 版本列表

- `GET /api/projects/:projectId/content-tasks/:taskId/versions`

用途：

- 查看内容版本历史

### 9.7 AI 生成写入

- `POST /api/projects/:projectId/content-tasks/:taskId/generate`

用途：

- 调用 AI 生成内容
- 写入 `ContentVersion`
- 记录 `AiCallLog`

---

## 10. DTO 设计建议

### 10.1 CreateContentTaskDto

建议字段：

- `accountId?`
- `platform?`
- `contentType?`
- `contentGoal?`
- `title?`
- `topic?`
- `targetAudience?`
- `requirement?`
- `plannedPublishAt?`
- `status?`
- `publishStatus?`
- `approvalStatus?`

### 10.2 UpdateContentTaskDto

建议字段：

- 与创建 DTO 一致，但全部可选

### 10.3 ContentTaskQueryDto

建议字段：

- `keyword?`
- `platform?`
- `contentType?`
- `status?`
- `publishStatus?`
- `approvalStatus?`
- `page?`
- `pageSize?`

### 10.4 ContentTaskStatusDto

建议字段：

- `status`

### 10.5 GenerateContentDto

建议字段：

- `promptTemplateCode?`
- `modelName?`
- `rewriteMode?`
- `toneStyle?`
- `extraInstructions?`

---

## 11. 前端页面设计

### 11.1 页面结构

建议新增以下页面：

- `/projects/[id]/tasks`
- `/projects/[id]/tasks/[taskId]`

### 11.2 列表页展示内容

建议列表卡片显示：

- 任务标题
- 平台
- 内容类型
- 状态
- 发布状态
- 计划发布时间
- 关联账号
- 最近更新时间

### 11.3 详情页展示内容

建议详情页分成 4 块：

- 任务基础信息
- 当前内容版本
- 版本历史
- AI 生成与人工编辑区

### 11.4 交互建议

- 新建任务使用右侧抽屉
- 编辑任务使用同一抽屉复用
- 状态修改使用按钮组或下拉菜单
- 版本历史用右侧面板或折叠区展示

---

## 12. 与现有模块的关系

### 12.1 与 ProjectModule 的关系

- 所有内容任务都必须属于一个项目
- 项目详情页应显示内容任务数量

### 12.2 与 BrandProfileModule 的关系

- 品牌画像是生成内容的上下文
- 生成内容时优先读取品牌画像

### 12.3 与 SocialAccountModule 的关系

- 内容任务可关联账号
- 内容任务可按平台和账号筛选

### 12.4 与 AiGatewayModule 的关系

- 内容生成必须通过 AI Gateway
- 生成结果必须写入版本表
- 每次调用必须记录日志

### 12.5 与 CalendarModule 的关系

- 计划发布时间可同步到日历项
- 日历项可反向引用内容任务

---

## 13. MVP 实现顺序

### 阶段 1

- 任务列表
- 任务详情
- 任务创建
- 任务编辑

### 阶段 2

- 状态流转
- 版本列表
- 当前版本展示

### 阶段 3

- AI 生成接口
- 生成结果写入版本
- AI 调用日志写入

### 阶段 4

- 日历联动
- 任务与发布计划互通

---

## 14. 验收标准

### 14.1 后端验收

- 能按项目创建和查询内容任务
- 能更新任务信息
- 能修改任务状态
- 能查看版本历史
- 能记录 AI 调用

### 14.2 前端验收

- 能在项目详情页进入内容任务模块
- 能新建任务
- 能编辑任务
- 能切换任务状态
- 能查看当前版本和历史版本

### 14.3 数据验收

- `content_tasks` 有记录
- `content_versions` 有记录
- `ai_call_logs` 有记录
- `calendar_items` 可逐步接入

---

## 15. 实施约束

后续实现必须遵守：

- 业务模块不能直接调用模型 API
- 所有 AI 调用必须走 `AIGatewayService`
- Prompt 模板必须走 `PromptsService`
- 文件必须走 `StorageService`
- 所有内容任务必须带 `projectId`
- 版本必须保留，不允许只覆盖不留痕

---

## 16. 结论

`ContentTaskModule` 是 MVP 从“项目资料管理”过渡到“内容生产管理”的关键模块。

它的正确实现方式不是一次把所有能力做满，而是先把：

```text
任务创建 -> 任务编辑 -> 版本保存 -> AI 生成 -> 状态流转
```

这条主链路跑通。


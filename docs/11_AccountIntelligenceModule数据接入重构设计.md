# AccountIntelligenceModule 数据接入重构设计

> 依据：`docs/browser_agent_data_connector_design_thinking.md`
> 目标：重新设计账号智能分析子系统的数据获取方式，避免把“解析账号链接”等同于“获取账号真实资料”。

---

## 1. 当前问题

现有 `AccountIntelligenceModule` 的方向已经能跑通最小流程，但数据获取思路有明显偏差：

1. URL 解析被误当成账号资料获取。
   - 例如 `https://xhslink.com/m/6RAADJEYzWN` 只能说明这是小红书短链。
   - 它不能稳定得出真实账号名、粉丝数、关注数、内容数、简介。

2. 账号基础信息缺少“来源”和“可信度”。
   - 当前字段能保存 `followerCount`、`bio` 等，但没有明确区分这些数据来自人工录入、官方 API、Browser Agent 观察、截图识别还是第三方导入。

3. 对标账号缺少观察任务。
   - 当前只是录入一个对标账号 URL。
   - 还没有“观察这个账号主页、记录内容风格、保存证据、提取结构化结论”的任务模型。

4. 分析直接读取账号表字段。
   - 这样会让 AI 误以为所有字段都是同等可信。
   - 正确做法是分析时读取“标准化数据 + 数据来源 + 可信度 + 是否人工确认”。

5. Browser Agent 没有产品化边界。
   - Browser Agent 应该是“网页观察助手”，不是批量爬虫。
   - 它负责低频、高价值、可留证据的网页观察和结构化提取。

---

## 2. 新设计总原则

### 2.1 AccountIntelligence 不直接负责抓数据

`AccountIntelligenceModule` 只负责：

- 账号诊断
- 对标分析
- 差距分析
- 运营方案生成
- 调用数据接入层获取标准化数据

它不应该直接实现：

- 小红书抓取逻辑
- 抖音抓取逻辑
- TikTok API 逻辑
- Browser Agent 网页操作逻辑
- CSV 解析逻辑
- 截图 OCR 逻辑

这些能力应该下沉到独立的 `DataConnectorLayer`。

### 2.2 URL 解析只是 L0 能力

输入账号链接后，系统只能先做：

- 判断平台
- 标准化 URL
- 尝试解析 handle
- 创建一个待补全的账号档案

不能承诺：

- 自动拿到真实账号名
- 自动拿到粉丝数
- 自动拿到简介
- 自动拿到内容数
- 自动找到对标账号

对于短链，正确结果应该是：

```json
{
  "platform": "xiaohongshu",
  "profileUrl": "https://xhslink.com/m/6RAADJEYzWN",
  "handle": null,
  "accountName": "小红书账号（待补充）",
  "confidence": 0.7,
  "nextAction": "需要人工确认或 Browser Agent 观察"
}
```

### 2.3 所有外部数据必须带来源和可信度

任何账号数据都要记录：

- `sourceType`
- `sourceMethod`
- `confidence`
- `capturedAt`
- `confirmedByUser`
- `evidence`
- `rawData`

推荐来源枚举：

```text
manual_input
official_api
platform_export
browser_observation
screenshot_analysis
third_party_import
internal_history
```

推荐可信度：

```text
high
medium
low
unknown
```

---

## 3. 新模块分层

### 3.1 AccountIntelligenceModule

业务分析层。

职责：

- 管理账号智能分析工作台
- 选择当前账号、快照、对标账号、观察结果
- 调用 AI 生成诊断
- 生成运营方案
- 保存分析结果和行动计划

不直接获取平台数据。

### 3.2 DataConnectorLayer

数据接入层。

职责：

- 接收业务模块的数据需求
- 判断平台能力
- 选择合适的数据来源
- 返回标准化数据结构
- 记录数据来源和证据

建议拆成：

```text
DataConnectorModule
├── ConnectorRegistry
├── AccountResolverConnector
├── ManualInputConnector
├── BrowserObservationConnector
├── OfficialApiConnector
├── PlatformExportConnector
├── ScreenshotAnalysisConnector
└── ThirdPartyImportConnector
```

### 3.3 BrowserObservationModule

浏览器观察层。

职责：

- 打开公开页面
- 辅助观察账号主页
- 辅助观察内容样本
- 辅助观察对标账号
- 截图留证
- 将页面观察结果结构化

它不是自动爬虫，不做绕过登录、绕过风控、批量采集。

### 3.4 EvidenceStore

证据层。

职责：

- 保存截图
- 保存观察记录
- 保存导入文件
- 保存原始 JSON
- 保存人工确认记录

后续 AI 分析必须能追溯“结论来自哪里”。

---

## 4. 重新定义账号数据获取流程

### 4.1 输入账号链接

用户输入：

```text
https://xhslink.com/m/6RAADJEYzWN
```

系统执行：

1. `AccountResolverConnector.resolve(url)`
2. 返回平台、标准化链接、handle、置信度
3. 创建 `SocialAccount`
4. 状态设为 `profile_incomplete`
5. 前端提示用户下一步补全资料或发起观察任务

### 4.2 补全账号资料

资料来源可以有三种：

```text
人工录入
Browser Agent 观察
官方 API / 后台导入
```

MVP 阶段优先支持：

- 人工录入
- Browser Agent 观察任务占位
- CSV / Excel 导入占位

### 4.3 生成账号快照

每次补充或采集账号资料，都生成 `SocialAccountSnapshot`。

快照不是简单保存最新值，而是保存：

- 当前账号资料
- 来源
- 可信度
- 证据
- 是否人工确认

### 4.4 添加对标账号

对标账号不应该只是一条 URL。

应当包含：

- 对标账号档案
- 为什么对标
- 观察结果
- 内容样本
- 证据截图
- 人工确认状态

### 4.5 分析账号

分析输入不再是简单的 `SocialAccount` 字段，而是：

```text
项目基础信息
品牌画像
当前账号最新快照
当前账号数据来源和可信度
当前账号内容样本
对标账号观察结果
对标账号内容样本
证据摘要
人工确认状态
```

AI 输出时必须区分：

- 确定结论
- 推测结论
- 数据不足
- 需要人工补充的信息

---

## 5. 数据模型调整建议

### 5.1 SocialAccount 新增状态

建议增加或使用 `status` 表达账号档案状态：

```text
active
inactive
profile_incomplete
waiting_observation
ready_for_analysis
```

如果不想扩大原有 `status` 语义，可以新增：

```prisma
profileStatus String @default("incomplete") @map("profile_status") @db.VarChar(32)
```

推荐值：

```text
incomplete
manual_completed
observed
api_synced
verified
```

### 5.2 SocialAccountSnapshot 扩展来源字段

当前已有 `source`，建议升级为更完整结构：

```prisma
sourceType       String  @default("manual_input") @map("source_type") @db.VarChar(64)
sourceMethod     String? @map("source_method") @db.VarChar(64)
confidence       String  @default("unknown") @db.VarChar(32)
confirmedByUser  Boolean @default(false) @map("confirmed_by_user")
evidenceId       BigInt? @map("evidence_id")
```

### 5.3 新增 DataAcquisitionJob

用于记录每次数据获取任务。

```prisma
model DataAcquisitionJob {
  id             BigInt   @id @default(autoincrement())
  projectId      BigInt   @map("project_id")
  accountId      BigInt?  @map("account_id")
  platform       String   @db.VarChar(64)
  targetUrl      String?  @map("target_url")
  targetType     String   @map("target_type") @db.VarChar(64)
  sourceType     String   @map("source_type") @db.VarChar(64)
  status         String   @default("pending") @db.VarChar(32)
  requestedBy    BigInt?  @map("requested_by")
  resultSummary  String?  @map("result_summary")
  errorMessage   String?  @map("error_message")
  createdAt      DateTime @default(now()) @map("created_at")
  completedAt    DateTime? @map("completed_at")
}
```

`targetType` 推荐值：

```text
own_account_profile
own_account_contents
competitor_profile
competitor_contents
platform_trend
third_party_report
```

`sourceType` 推荐值：

```text
manual_input
browser_observation
official_api
platform_export
screenshot_analysis
third_party_import
```

### 5.4 新增 DataEvidence

用于保存证据。

```prisma
model DataEvidence {
  id             BigInt   @id @default(autoincrement())
  projectId      BigInt   @map("project_id")
  jobId          BigInt?  @map("job_id")
  accountId      BigInt?  @map("account_id")
  evidenceType   String   @map("evidence_type") @db.VarChar(64)
  title          String?  @db.VarChar(255)
  url            String?
  fileUrl        String?  @map("file_url")
  rawText        String?  @map("raw_text")
  rawJson        Json?    @map("raw_json")
  capturedAt     DateTime @default(now()) @map("captured_at")
  createdAt      DateTime @default(now()) @map("created_at")
}
```

`evidenceType` 推荐值：

```text
screenshot
html_extract
manual_note
csv_import
api_response
browser_summary
```

### 5.5 新增 CompetitorObservation

对标账号需要观察记录，而不是只保存账号链接。

```prisma
model CompetitorObservation {
  id              BigInt   @id @default(autoincrement())
  projectId       BigInt   @map("project_id")
  competitorId    BigInt   @map("competitor_id")
  jobId           BigInt?  @map("job_id")
  positioning     String?
  contentStyle    String?  @map("content_style")
  topicPatterns   Json?    @map("topic_patterns")
  titlePatterns   Json?    @map("title_patterns")
  coverStyle      String?  @map("cover_style")
  conversionPath  String?  @map("conversion_path")
  strengths       Json?
  weaknesses      Json?
  evidenceIds     Json?    @map("evidence_ids")
  confidence      String   @default("unknown") @db.VarChar(32)
  createdAt       DateTime @default(now()) @map("created_at")
}
```

---

## 6. API 调整建议

### 6.1 URL 解析

```text
POST /api/projects/:projectId/account-intelligence/resolve
```

只做平台识别和账号档案创建。

返回必须明确：

```json
{
  "resolved": {
    "platform": "xiaohongshu",
    "profileUrl": "...",
    "handle": null,
    "accountName": "小红书账号（待补充）",
    "confidence": 0.72
  },
  "nextActions": [
    "manual_profile_input",
    "browser_observation"
  ]
}
```

### 6.2 创建数据获取任务

```text
POST /api/projects/:projectId/data-acquisition-jobs
```

请求：

```json
{
  "targetType": "competitor_profile",
  "sourceType": "browser_observation",
  "platform": "xiaohongshu",
  "targetUrl": "https://...",
  "accountId": "1"
}
```

### 6.3 保存人工资料

```text
POST /api/projects/:projectId/accounts/:accountId/intelligence/manual-profile
```

用途：

- 明确这是人工补录
- 自动生成快照
- 标记 `confirmedByUser = true`

### 6.4 保存 Browser Agent 观察结果

```text
POST /api/projects/:projectId/accounts/:accountId/intelligence/browser-observations
```

用途：

- 保存观察摘要
- 保存截图证据
- 保存结构化提取结果
- 生成快照或对标观察记录

### 6.5 分析前检查

```text
GET /api/projects/:projectId/accounts/:accountId/intelligence/readiness
```

返回：

```json
{
  "ready": false,
  "missing": [
    "账号简介",
    "内容样本",
    "至少 1 个已确认对标账号"
  ],
  "warnings": [
    "粉丝数来自人工录入，可信度为 medium"
  ]
}
```

---

## 7. 前端流程重构

### 7.1 当前页面不应叫“同步账号快照”

MVP 阶段更准确的页面分区：

```text
1. 账号链接识别
2. 账号资料补全
3. 数据来源与可信度
4. 对标账号池
5. 对标观察记录
6. 分析准备度
7. 生成诊断
8. 生成运营方案
```

### 7.2 账号资料补全表单

字段：

- 账号名称
- 平台
- 主页链接
- 头像
- 简介
- 粉丝数
- 关注数
- 内容数
- 账号定位
- 目标受众
- 内容风格
- 转化路径
- 数据来源
- 可信度
- 是否人工确认

### 7.3 对标账号池

每个对标账号显示：

- 账号名称
- 平台
- 链接
- 为什么对标
- 确认状态
- 是否已有观察记录
- 证据数量
- 最近观察时间

### 7.4 分析准备度

生成分析前显示：

```text
账号基础资料：完整 / 不完整
账号快照：有 / 无
内容样本：有 / 无
对标账号：数量
对标观察：有 / 无
数据可信度：高 / 中 / 低
```

数据不足时允许继续分析，但 AI 输出必须标明“数据不足”。

---

## 8. Browser Agent 在本模块中的定位

Browser Agent 不负责“自动抓取一切”，只负责以下任务：

### 8.1 账号主页观察

输入：

```text
账号主页 URL
```

输出：

- 可见账号名
- 可见简介
- 可见粉丝数
- 可见内容数
- 主页定位判断
- 截图证据
- 字段可信度

### 8.2 对标账号观察

输入：

```text
对标账号主页 URL
```

输出：

- 账号定位
- 内容栏目
- 标题风格
- 封面风格
- 爆款内容共性
- 转化路径
- 值得参考点
- 不建议模仿点
- 截图证据

### 8.3 内容样本观察

输入：

```text
账号主页或内容列表页
```

输出：

- 最近内容标题
- 内容类型
- 发布时间
- 可见互动数
- 选题模式
- 表达风格

### 8.4 运行边界

必须遵守：

- 不绕过登录
- 不绕过验证码
- 不批量采集
- 不访问非公开数据
- 不自动发布或删除内容
- 不处理支付、授权、安全设置
- 高风险动作必须人工完成

---

## 9. MVP 调整后的实施顺序

### 阶段 1：修正数据语义

- URL 解析只返回 L0 信息
- 短链不再生成错误账号名
- 账号信息补录改名为“人工资料补全”
- 快照保存 `sourceType`、`confidence`、`confirmedByUser`
- 分析前显示数据缺口

### 阶段 2：补对标观察

- 新增对标账号池
- 新增对标观察记录
- 允许人工填写对标观察摘要
- 分析时读取对标观察，而不是只读取对标账号名称

### 阶段 3：引入 Browser Agent 任务模型

- 新增 `DataAcquisitionJob`
- 新增 `DataEvidence`
- 前端可以创建“网页观察任务”
- 先人工粘贴观察结果，后续再接真实 Browser Agent

### 阶段 4：接入真实 Browser Agent

- 实现公开页面观察
- 保存截图证据
- 提取结构化观察结果
- 用户确认后入库

### 阶段 5：扩展官方 API / 导入能力

- TikTok / X 等平台优先接官方 API
- 支持后台 CSV / Excel 导入
- 支持第三方工具报告导入

---

## 10. 结论

账号智能分析子系统的核心不应该是“自动抓账号数据”，而应该是：

```text
多来源数据接入 -> 数据可信度标记 -> 人工确认 -> 对标观察 -> AI 诊断 -> 运营方案
```

MVP 阶段应承认平台数据能力不完整，把系统设计成“可补录、可观察、可留证、可分析”的工作台。

这样做的好处是：

- 不依赖不稳定的平台抓取
- 不把短链解析误当成真实账号资料
- 数据来源清楚
- AI 分析更可信
- 后续可以平滑接入 Browser Agent、官方 API、CSV 导入和第三方工具


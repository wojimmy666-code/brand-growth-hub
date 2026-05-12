# AI 营销平台 MVP 版本功能说明

> 项目名称：AI 品牌增长操作系统 / AI 营销内容生产平台  
> 文档类型：MVP 功能说明  
> 版本：v0.1  
> 目标：用于后续 AI 理解需求、拆分任务、生成代码与页面  
> 当前阶段：MVP，不考虑多用户权限管理和 AI 成本管理，但必须预留接口和数据结构扩展点

---

## 1. MVP 版本定位

MVP 版本不是完整的 AI 营销自动化平台，而是用于验证核心闭环：

```text
项目资料录入
    ↓
AI 内容策划
    ↓
AI 脚本 / 文案 / 分镜 / 提示词生成
    ↓
内容任务管理
    ↓
内容日历
    ↓
人工发布
    ↓
手动录入数据
    ↓
AI 数据复盘与下一轮建议
```

MVP 的核心目标是：

```text
1. 跑通多项目内容生产流程
2. 建立项目资料库和素材资产库
3. 验证 AI Gateway + Prompt 模板 + 内容工作流
4. 生成可用于小红书、抖音等平台的内容草稿
5. 让后续扩展多用户、权限、成本控制、自动发布变得容易
```

---

## 2. MVP 暂不包含的能力

MVP 阶段暂不实现以下复杂能力：

```text
1. 多用户权限管理
2. 复杂 RBAC 权限系统
3. AI 成本看板
4. 项目预算控制
5. 模型调用费用统计
6. 自动发布到小红书 / 抖音 / TikTok
7. 自动抓取平台数据
8. 完整审批流
9. 多租户 SaaS
10. Kubernetes 生产级集群部署
```

但必须在架构上预留：

```text
1. user_id 字段
2. project_id 字段
3. model_provider / model_name 字段
4. ai_call_log 表
5. cost 字段可为空
6. permission hook
7. approval_status 字段
8. publish_status 字段
```

---

## 3. MVP 用户角色

MVP 版本只考虑一个系统使用者：

```text
管理员 / 运营负责人
```

该用户拥有全部操作权限。

MVP 登录方式可以简单处理：

```text
单管理员账号
配置文件或数据库保存账号密码
JWT 登录
无复杂角色权限
```

预留未来角色：

```text
超级管理员
项目负责人
内容策划
视频制作
发布运营
数据分析
只读成员
外部协作者
```

---

## 4. MVP 核心业务对象

### 4.1 Project 项目

项目是平台的最高业务单位。

示例项目：

```text
汽车配件
美容院
量化
苗木
服装
```

每个项目包含：

```text
项目名称
项目行业
项目简介
目标客户
主营产品 / 服务
品牌关键词
平台账号
素材资产
内容任务
内容数据
```

---

### 4.2 BrandProfile 品牌资料

品牌资料用于让 AI 理解项目。

字段建议：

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

---

### 4.3 SocialAccount 平台账号

MVP 阶段只做账号资料管理，不做真实平台授权。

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

字段建议：

```text
所属项目
平台类型
账号名称
账号定位
目标人群
内容风格
主要转化目标
当前粉丝数
备注
```

---

### 4.4 Asset 素材资产

素材资产用于 AI 生成内容时引用。

类型：

```text
图片
视频
音频
文档
Logo
产品图
门店图
基地图
案例图
其他素材
```

字段建议：

```text
所属项目
素材名称
素材类型
文件地址
文件大小
文件格式
素材标签
素材描述
是否可用于 AI 生成
上传时间
```

---

### 4.5 ContentTask 内容任务

内容任务是 MVP 的核心对象。

一个内容任务代表一条待制作或已制作的营销内容。

字段建议：

```text
所属项目
所属账号
发布平台
内容目标
内容类型
内容标题
内容状态
内容主题
目标人群
AI 生成结果
人工修改结果
计划发布时间
实际发布时间
发布状态
内容评分
备注
```

内容类型：

```text
小红书图文
抖音短视频
视频号内容
TikTok 短视频
朋友圈文案
公众号文章
招聘内容
产品种草
案例分享
科普内容
```

内容目标：

```text
曝光
涨粉
收藏
私信
线索
成交
招聘
品牌信任
```

内容状态：

```text
draft：草稿
planning：策划中
generated：已生成
editing：人工修改中
ready：待发布
published：已发布
reviewed：已复盘
archived：归档
```

---

### 4.6 ContentVersion 内容版本

同一条内容可能会有多个 AI 生成版本。

字段建议：

```text
内容任务 ID
版本号
版本类型
标题
正文
脚本
分镜
图片提示词
视频提示词
发布文案
AI 原始输出
人工修改内容
是否当前版本
创建时间
```

版本类型：

```text
ai_generated
human_edited
final
```

---

### 4.7 Calendar 内容日历

用于规划内容发布节奏。

字段建议：

```text
所属项目
所属账号
内容任务
计划日期
计划时间
平台
内容类型
状态
备注
```

---

### 4.8 ManualMetric 手动数据录入

MVP 阶段不自动抓取平台数据，允许人工录入。

字段建议：

```text
内容任务 ID
曝光量
播放量
点赞数
收藏数
评论数
分享数
私信数
线索数
成交数
成交金额
备注
录入日期
```

---

## 5. MVP 核心功能模块

---

# 5.1 登录模块

## 功能说明

提供简单管理员登录。

## MVP 范围

```text
1. 管理员账号登录
2. JWT Token
3. 退出登录
4. 登录状态保持
```

## 暂不实现

```text
1. 多用户
2. 角色权限
3. 部门权限
4. 项目权限隔离
5. 操作审计
```

## 预留接口

```text
currentUser
user_id
role_code
permission_check()
```

---

# 5.2 项目管理模块

## 功能说明

管理不同业务项目。

## 功能列表

```text
1. 新建项目
2. 编辑项目
3. 删除项目
4. 项目列表
5. 项目详情
6. 项目状态启用 / 停用
```

## 项目字段

```text
项目名称
项目行业
项目简介
目标客户
主营产品 / 服务
品牌关键词
备注
状态
```

## 页面建议

```text
项目列表页
项目详情页
项目编辑页
```

---

# 5.3 品牌资料模块

## 功能说明

录入每个项目的品牌、产品、客户、竞品、话术等资料，用于 AI 生成上下文。

## 功能列表

```text
1. 编辑品牌基础资料
2. 编辑产品 / 服务资料
3. 编辑目标客户画像
4. 编辑核心卖点
5. 编辑内容禁忌
6. 编辑常见客户问题
7. 保存为项目知识库
```

## AI 使用方式

当生成内容时，系统会自动读取：

```text
项目基础资料
品牌资料
目标客户
账号定位
历史内容
素材描述
```

作为 Prompt 上下文。

---

# 5.4 平台账号模块

## 功能说明

管理每个项目下的小红书、抖音、TikTok 等账号资料。

## MVP 范围

只管理账号信息，不接入真实平台授权。

## 功能列表

```text
1. 新增账号
2. 编辑账号
3. 删除账号
4. 查看账号列表
5. 设置账号定位
6. 设置内容风格
7. 设置转化目标
```

## 账号字段

```text
平台
账号名称
账号主页链接
账号定位
目标人群
内容风格
转化目标
当前粉丝数
备注
```

---

# 5.5 素材资产库模块

## 功能说明

上传并管理项目相关素材。

## 功能列表

```text
1. 上传图片
2. 上传视频
3. 上传文档
4. 素材列表
5. 素材详情
6. 素材标签
7. 素材描述
8. 删除素材
```

## 文件存储

MVP 推荐：

```text
本地开发：本地文件系统 / MinIO
正式部署：阿里云 OSS 或 AWS S3
```

## 素材标签示例

```text
门店
产品
案例
老板
员工
基地
包装
客户反馈
可用于封面
可用于视频
```

---

# 5.6 AI 内容策划模块

## 功能说明

根据项目资料和账号定位，生成内容方向、选题、标题、内容矩阵。

## 功能列表

```text
1. 选择项目
2. 选择平台账号
3. 选择内容目标
4. 生成内容选题
5. 生成内容矩阵
6. 生成一周内容计划
7. 保存选题为内容任务
```

## 输入

```text
项目
账号
平台
目标人群
内容目标
内容周期
补充要求
```

## 输出

```text
内容方向
选题列表
平台适配建议
内容目标
优先级
推荐发布时间
```

---

# 5.7 AI 内容生成模块

## 功能说明

为内容任务生成文案、脚本、分镜、图片提示词、视频提示词。

## 支持生成类型

```text
小红书标题
小红书正文
抖音短视频脚本
视频分镜
图片生成提示词
视频生成提示词
发布文案
评论区引导
私信引导话术
```

## MVP 重点

MVP 阶段不直接生成 AI 视频，只生成：

```text
脚本
分镜
图片提示词
视频提示词
发布文案
```

也可以预留图片生成接口，但可先不接入。

## 输入

```text
内容任务
项目资料
账号定位
内容目标
平台
补充要求
```

## 输出

```text
标题
正文
脚本
分镜
提示词
标签
CTA
风险提示
```

---

# 5.8 Prompt 模板模块

## 功能说明

管理 AI 生成所需 Prompt 模板。

## MVP 范围

可以先内置模板，也可以做简单后台编辑。

## Prompt 类型

```text
内容策划 Prompt
小红书文案 Prompt
抖音脚本 Prompt
短视频分镜 Prompt
图片提示词 Prompt
视频提示词 Prompt
内容复盘 Prompt
```

## 预留字段

```text
模板名称
任务类型
模板版本
系统提示词
用户提示词模板
输出格式要求
是否启用
```

---

# 5.9 AI Gateway 基础模块

## 功能说明

统一 AI 调用入口。

MVP 阶段先接入 1-2 个文本大模型即可。

## MVP 能力

```text
1. 统一 AI 请求格式
2. 统一 AI 返回格式
3. 支持模型配置
4. 支持 Prompt 模板渲染
5. 保存 AI 调用日志
6. 预留成本字段
7. 预留模型路由字段
```

## 暂不实现

```text
1. 复杂模型路由
2. 成本控制
3. 自动降级
4. 多供应商权重调度
5. 预算审批
```

## 必须预留

```text
provider
model_name
input_tokens
output_tokens
estimated_cost
actual_cost
request_id
task_type
status
```

---

# 5.10 内容任务管理模块

## 功能说明

统一管理所有内容任务。

## 功能列表

```text
1. 创建内容任务
2. 编辑内容任务
3. 查看内容任务列表
4. 查看任务详情
5. AI 生成内容
6. 保存 AI 生成版本
7. 人工编辑内容
8. 标记任务状态
9. 归档内容任务
```

## 内容任务详情页建议包含

```text
基础信息
项目资料摘要
账号信息
内容目标
AI 生成结果
版本记录
计划发布时间
数据录入
复盘建议
```

---

# 5.11 内容日历模块

## 功能说明

以日历形式查看待发布内容。

## MVP 功能

```text
1. 周视图
2. 月视图可选
3. 按项目筛选
4. 按平台筛选
5. 拖动调整日期可后续实现
6. 点击进入内容任务详情
```

## 日历状态

```text
草稿
待生成
待编辑
待发布
已发布
已复盘
```

---

# 5.12 手动数据录入模块

## 功能说明

MVP 不自动抓取平台数据，由人工录入内容发布后的效果。

## 功能列表

```text
1. 录入曝光
2. 录入播放
3. 录入点赞
4. 录入收藏
5. 录入评论
6. 录入分享
7. 录入私信
8. 录入线索
9. 录入成交
10. 录入成交金额
```

## 录入位置

```text
内容任务详情页
数据复盘页
```

---

# 5.13 AI 数据复盘模块

## 功能说明

基于人工录入的数据，让 AI 给出内容复盘和下一轮优化建议。

## 输入

```text
内容原文
标题
脚本
平台
目标
数据表现
项目资料
账号定位
```

## 输出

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

---

# 5.14 首页工作台

## 功能说明

首页展示整个 MVP 系统的核心概览。

## 页面模块

```text
1. 项目选择
2. 本周内容任务数
3. 已发布内容数
4. 待生成任务
5. 待发布内容
6. 待复盘内容
7. 内容生产流水线
8. 本周内容日历
9. 最近 AI 生成记录
10. 最近数据复盘建议
```

## 说明

MVP 首页可以使用之前选择的“方案二：浅色高级 SaaS”风格。

但 AI 成本卡片在 MVP 阶段可以显示为“预留模块”：

```text
AI 成本中心
MVP 暂未启用
已记录基础调用日志，后续可开启成本统计
```

---

## 6. MVP 页面清单

### 6.1 必须开发页面

```text
登录页
首页工作台
项目列表页
项目详情页
项目编辑页
品牌资料编辑页
账号列表页
账号编辑页
素材资产库页
内容任务列表页
内容任务详情页
AI 内容生成页
内容日历页
数据录入页
数据复盘页
Prompt 模板页
系统设置页
```

### 6.2 可后置页面

```text
模型配置页
AI 调用日志页
成本中心页
审批中心页
多用户管理页
角色权限页
```

---

## 7. MVP 主要业务流程

---

### 7.1 新项目初始化流程

```text
创建项目
    ↓
填写品牌资料
    ↓
添加平台账号
    ↓
上传素材
    ↓
生成账号定位建议
    ↓
生成第一周内容计划
```

---

### 7.2 内容生产流程

```text
选择项目
    ↓
选择平台账号
    ↓
选择内容目标
    ↓
填写补充要求
    ↓
AI 生成选题
    ↓
选择选题生成内容任务
    ↓
AI 生成文案 / 脚本 / 分镜 / 提示词
    ↓
人工编辑
    ↓
加入内容日历
    ↓
人工发布
```

---

### 7.3 数据复盘流程

```text
内容发布后
    ↓
人工录入数据
    ↓
AI 分析内容表现
    ↓
生成复盘报告
    ↓
生成下一轮优化建议
    ↓
创建新内容任务
```

---

## 8. MVP API 接口建议

### 8.1 项目接口

```text
GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
```

### 8.2 品牌资料接口

```text
GET /api/projects/:projectId/brand-profile
PUT /api/projects/:projectId/brand-profile
```

### 8.3 账号接口

```text
GET    /api/projects/:projectId/accounts
POST   /api/projects/:projectId/accounts
GET    /api/accounts/:id
PUT    /api/accounts/:id
DELETE /api/accounts/:id
```

### 8.4 素材接口

```text
GET    /api/projects/:projectId/assets
POST   /api/projects/:projectId/assets/upload
GET    /api/assets/:id
PUT    /api/assets/:id
DELETE /api/assets/:id
```

### 8.5 内容任务接口

```text
GET    /api/projects/:projectId/content-tasks
POST   /api/projects/:projectId/content-tasks
GET    /api/content-tasks/:id
PUT    /api/content-tasks/:id
DELETE /api/content-tasks/:id
POST   /api/content-tasks/:id/generate
POST   /api/content-tasks/:id/versions
GET    /api/content-tasks/:id/versions
```

### 8.6 AI 接口

```text
POST /api/ai/generate
POST /api/ai/plan-content
POST /api/ai/generate-copy
POST /api/ai/generate-script
POST /api/ai/generate-storyboard
POST /api/ai/generate-prompts
POST /api/ai/review-content
```

### 8.7 日历接口

```text
GET  /api/calendar
POST /api/calendar/items
PUT  /api/calendar/items/:id
DELETE /api/calendar/items/:id
```

### 8.8 数据录入接口

```text
GET  /api/content-tasks/:id/metrics
POST /api/content-tasks/:id/metrics
PUT  /api/metrics/:id
```

---

## 9. MVP 数据结构预留说明

虽然 MVP 不做多用户权限和成本管理，但需要保留以下字段。

### 9.1 用户预留

```text
created_by
updated_by
user_id
```

### 9.2 权限预留

```text
tenant_id
owner_user_id
visibility
```

MVP 可以默认为：

```text
tenant_id = 1
owner_user_id = admin
visibility = private
```

### 9.3 成本预留

```text
ai_call_log
provider
model_name
input_tokens
output_tokens
estimated_cost
actual_cost
currency
```

MVP 中成本字段可以为空或为 0。

### 9.4 审批预留

```text
approval_status
review_status
reviewed_by
reviewed_at
```

MVP 默认：

```text
approval_status = not_required
```

---

## 10. MVP 成功标准

MVP 完成后，应该能够做到：

```text
1. 创建多个项目
2. 为每个项目录入品牌资料
3. 上传项目素材
4. 添加平台账号
5. AI 生成内容选题
6. AI 生成小红书文案
7. AI 生成抖音短视频脚本
8. AI 生成分镜和图片 / 视频提示词
9. 创建内容任务
10. 加入内容日历
11. 人工发布后录入数据
12. AI 生成数据复盘和优化建议
13. 所有 AI 调用经过 AI Gateway
14. 所有数据都带 project_id
15. 预留用户、权限、成本、审批扩展字段
```

---

## 11. MVP 不变原则

开发 MVP 时必须遵守：

```text
1. 不把 Prompt 写死在业务代码中
2. 不让业务模块直接调用大模型 API
3. 所有 AI 调用必须经过 AI Gateway
4. 所有核心数据必须带 project_id
5. 文件必须通过统一 StorageService
6. 内容必须有版本记录
7. AI 返回结果尽量结构化
8. 成本管理虽然不启用，但调用日志必须保留扩展字段
```

---

## 12. MVP 后续升级方向

MVP 完成后，可以继续升级：

```text
1. 多用户与角色权限
2. AI 成本中心
3. 模型路由与降级
4. 预算控制与审批
5. 图片生成
6. 视频生成
7. 自动发布
8. 数据自动采集
9. Agent 工作流
10. ROI 分析
11. 多租户 SaaS
```

---

## 13. 给后续 AI 的理解提示

后续 AI 生成代码时，请理解：

```text
这是一个 AI 营销平台 MVP。
当前重点不是完整自动化，而是跑通项目资料 → AI 内容生成 → 内容任务 → 内容日历 → 手动数据录入 → AI 复盘的闭环。
MVP 不做多用户权限和成本管理，但所有数据表、接口和代码结构必须为权限和成本控制预留扩展点。
业务模块不能直接调用 OpenAI、Claude、Gemini、豆包、通义、DeepSeek 等模型 API，必须统一通过 AI Gateway。
```

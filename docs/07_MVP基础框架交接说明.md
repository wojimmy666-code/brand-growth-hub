# MVP 基础框架交接说明

> 当前状态：前后端基础框架已搭建完成  
> 交接目标：后续模型可以直接从业务模块开发开始，不需要重新搭工程

---

## 1. 已完成内容

### 1.1 Monorepo

```text
package.json
package-lock.json
tsconfig.base.json
.env.example
docker-compose.yml
README.md
```

Workspace：

```text
apps/web
apps/api
packages/shared
```

### 1.2 前端基础

位置：

```text
apps/web
```

已完成：

```text
Next.js App Router
TypeScript
Tailwind CSS
浅色 SaaS 主题变量
登录页
首页工作台占位页
AppShell 顶部导航
API client
```

当前页面：

```text
/login
/dashboard
/
```

### 1.3 后端基础

位置：

```text
apps/api
```

已完成：

```text
NestJS
ConfigModule
PrismaModule
AuthModule
HealthModule
PromptsModule
AIGatewayModule
StorageModule 占位
统一 ApiResponse Interceptor
统一异常 Filter
JWT 登录
Prisma schema
seed 脚本
OpenAI-compatible Adapter
AI 调用日志写入
```

当前 API：

```text
GET  /api/health
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
GET  /api/prompts
POST /api/ai/generate
```

### 1.4 共享包

位置：

```text
packages/shared
```

已完成：

```text
ApiResponse
ContentTaskStatus
PublishStatus
ApprovalStatus
AiTaskType
AIRequest
AIResponse
MVP_AI_TASK_TYPES
```

---

## 2. 已验证命令

已执行并通过：

```bash
npm install
npm run prisma:generate
npm run typecheck
npm run build
npm run lint
```

说明：

```text
typecheck 会先构建 @bgh/shared，再检查 api 和 web。
build 会依次构建 shared、api、web。
```

---

## 3. 本地启动步骤

1. 复制环境变量：

```bash
cp .env.example .env
```

Windows PowerShell 可手动复制 `.env.example` 为 `.env`。

2. 启动数据库：

```bash
docker compose up -d postgres redis
```

3. 生成 Prisma Client：

```bash
npm run prisma:generate
```

4. 初始化数据库：

```bash
npm run prisma:migrate
npm run db:seed
```

5. 启动开发环境：

```bash
npm run dev
```

默认地址：

```text
Web: http://localhost:3000
API: http://localhost:3001/api/health
```

默认管理员：

```text
username: admin
password: admin123456
```

---

## 4. 当前重要约束

后续开发必须继续遵守：

```text
业务模块不能直接调用模型 API
所有 AI 调用必须走 AIGatewayService
Prompt 必须通过 PromptsService 加载
文件必须通过 StorageService
AI 生成内容必须保存 content_versions
AI 调用必须写入 ai_call_logs
核心业务数据必须带 project_id
```

---

## 5. 下一阶段建议任务

后续模型应按以下顺序继续：

### 5.1 ProjectModule

```text
实现项目 CRUD
实现 /api/projects
实现 /projects 页面
实现 /projects/new 页面
实现 /projects/[id] 页面
```

### 5.2 BrandProfileModule

```text
实现品牌资料查询和保存
实现 /api/projects/:projectId/brand-profile
实现 /projects/[id]/brand-profile 页面
```

### 5.3 SocialAccountModule

```text
实现平台账号 CRUD
实现 /api/projects/:projectId/accounts
实现 /projects/[id]/accounts 页面
```

### 5.4 AssetModule

```text
完善 LocalStorageService
实现素材上传
实现 /api/projects/:projectId/assets
实现 /projects/[id]/assets 页面
```

### 5.5 ContentTaskModule

```text
实现内容任务 CRUD
实现内容版本管理
接入 AIGatewayService
实现 /content、/content/new、/content/[id]
```

---

## 6. 给后续模型的提示词

可以直接使用以下指令继续开发：

```text
你正在接手 BrandGrowthHub 项目。基础 monorepo 已搭建完成，已通过 npm run typecheck、npm run build、npm run lint。

请先阅读 docs/05_MVP项目规划与设计.md、docs/06_MVP阶段开发计划.md、docs/07_MVP基础框架交接说明.md。

当前已完成 Next.js 前端、NestJS 后端、Prisma schema、Auth、Prompt、AI Gateway、Storage 占位和共享类型。

下一步请从 ProjectModule 开始，实现项目 CRUD API 和对应前端页面。保持以下约束：
- 所有核心业务数据带 project_id。
- 业务模块不能直接调用模型 API。
- AI 调用走 AIGatewayService。
- Prompt 走 PromptsService。
- 文件走 StorageService。
- 不要提前做复杂 RBAC、成本中心、Agent、自动发布。
```


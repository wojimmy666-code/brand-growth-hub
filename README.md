# BrandGrowthHub

AI 品牌增长运营系统 MVP 基础工程。

## 当前结构

```text
apps/web        Next.js 前端
apps/api        NestJS 后端
packages/shared 共享类型和常量
docs            产品、架构、开发文档
scripts         本地启动和停止脚本
```

## 本地启动

1. 安装依赖

```bash
npm install
```

2. 复制环境变量

```bash
cp .env.example .env
```

3. 启动数据库

```bash
docker compose up -d postgres redis
```

如果没有 Docker Desktop，也可以使用本地 PostgreSQL，只要 `localhost:5432` 可访问即可。

4. 生成 Prisma Client

```bash
npm run prisma:generate
```

5. 初始化数据库

```bash
npm run prisma:migrate
npm run db:seed
```

6. 启动开发环境

```bash
npm run dev
```

Windows 一键启动：

```text
scripts\start-local.bat
```

## 默认地址

- Web: `http://localhost:3000`
- API: `http://localhost:3001/api/health`

## 默认账号

seed 脚本会创建：

```text
username: admin
password: admin123456
```

正式环境必须修改默认密码和 `JWT_SECRET`。

## 开发约束

MVP 阶段遵循：

```text
所有 AI 调用经过 AIGatewayService
所有 Prompt 通过 PromptTemplateService 加载
所有文件通过 StorageService 处理
所有核心业务数据保留 project_id 关联
所有 AI 调用记录写入 ai_call_logs
```

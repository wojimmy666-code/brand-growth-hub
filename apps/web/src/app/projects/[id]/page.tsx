import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectVisitTracker } from '@/components/dashboard/project-visit-tracker';
import { AppShell } from '@/components/layout/app-shell';
import { BrandProfileEditor } from '@/components/projects/brand-profile-editor';
import { ProjectBasicInfoEditor } from '@/components/projects/project-basic-info-editor';
import { AccountManager } from '@/components/projects/account-manager';

type AccountItem = {
  id: string;
  platform: string;
  accountName: string;
  status: string;
  homepageUrl?: string | null;
  handle?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  verified?: boolean;
  positioning?: string | null;
  targetAudience?: string | null;
  contentStyle?: string | null;
  conversionGoal?: string | null;
  followerCount: number;
  followingCount?: number;
  contentCount?: number;
  extra?: unknown;
};

type BrandProfile = {
  id: string;
  brandName?: string | null;
  brandStory?: string | null;
  coreSellingPoints?: string | null;
  targetAudience?: string | null;
  priceRange?: string | null;
  conversionPath?: string | null;
  commonQuestions?: string | null;
  competitorInfo?: string | null;
  contentConstraints?: string | null;
  toneStyle?: string | null;
  visualStyle?: string | null;
  extra?: unknown;
};

type ProjectDetail = {
  id: string;
  name: string;
  industry?: string | null;
  description?: string | null;
  targetCustomer?: string | null;
  mainProducts?: string | null;
  brandKeywords?: string | null;
  status: 'active' | 'archived';
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  brandProfileId?: string | null;
  accountCount: number;
  assetCount: number;
  contentTaskCount: number;
  calendarItemCount: number;
  brandProfile: BrandProfile | null;
  accounts: AccountItem[];
};

type TaskItem = {
  id: string;
  projectId: string;
  accountId?: string | null;
  platform?: string | null;
  contentType?: string | null;
  contentGoal?: string | null;
  title?: string | null;
  topic?: string | null;
  targetAudience?: string | null;
  requirement?: string | null;
  status: string;
  publishStatus: string;
  approvalStatus: string;
  plannedPublishAt?: string | null;
  publishedAt?: string | null;
  score?: string | null;
  createdAt: string;
  updatedAt: string;
  account?: {
    id: string;
    platform: string;
    accountName: string;
  } | null;
  versionCount: number;
  calendarItemCount: number;
  metricCount: number;
  reviewCount: number;
  currentVersion?: {
    id: string;
    versionNo: number;
    versionType: string;
    title?: string | null;
    isCurrent: boolean;
    createdAt: string;
  } | null;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';
export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, tasks] = await Promise.all([getProjectDetail(id), getProjectTasks(id)]);

  if (!project) {
    notFound();
  }

  return (
    <AppShell>
      <ProjectVisitTracker
        project={{
          id: project.id,
          name: project.name,
          industry: project.industry,
          status: project.status,
          accountCount: project.accountCount,
          contentTaskCount: project.contentTaskCount,
          calendarItemCount: project.calendarItemCount,
          href: `/projects/${project.id}`,
          updatedAt: project.updatedAt
        }}
      />
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-6 rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div>
              <div className="flex items-center gap-3 text-sm">
                <Link href="/projects" className="font-semibold text-primary">
                  返回项目列表
                </Link>
                <span className="text-muted">/</span>
                <span className="text-muted">项目详情</span>
              </div>
              <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-text">{project.name}</h1>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                {project.industry ? <Tag>{project.industry}</Tag> : null}
                <Tag tone={project.status === 'active' ? 'success' : 'muted'}>
                  {project.status === 'active' ? '进行中' : '已归档'}
                </Tag>
              </div>
            </div>
            <div className="flex gap-3">
              <ProjectBasicInfoEditor project={project} />
              <Link
                href={`/projects/${project.id}/tasks`}
                className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
              >
                内容任务
              </Link>
              <Link
                href={`/projects/${project.id}/calendar`}
                className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
              >
                内容日历
              </Link>
              <button className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white">归档项目</button>
            </div>
          </div>

          <p className="max-w-4xl text-base leading-7 text-muted">{project.description || '暂无项目简介'}</p>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="账号" value={project.accountCount} />
            <MetricCard label="品牌画像" value={project.brandProfile ? 1 : 0} />
            <MetricCard label="内容任务" value={project.contentTaskCount} />
            <MetricCard label="日历项" value={project.calendarItemCount} />
          </div>
        </section>

        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-text">项目摘要</h2>
              <p className="mt-2 text-sm text-muted">项目基础信息以摘要条展示，编辑入口在右上角。</p>
            </div>
            <span className="text-sm text-muted">更新于 {formatDate(project.updatedAt)}</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <InfoBlock label="行业" value={project.industry || '未填写'} />
            <InfoBlock label="目标客户" value={project.targetCustomer || '未填写'} />
            <InfoBlock label="主推产品" value={project.mainProducts || '未填写'} />
            <InfoBlock label="品牌关键词" value={project.brandKeywords || '未填写'} />
            <InfoBlock label="状态" value={project.status === 'active' ? '进行中' : '已归档'} />
            <InfoBlock label="创建者" value={project.createdBy || '系统'} />
            <InfoBlock label="更新者" value={project.updatedBy || '系统'} />
            <InfoBlock label="品牌画像" value={project.brandProfile ? '已配置' : '待配置'} />
          </div>
        </section>

        <BrandProfileEditor projectId={project.id} projectName={project.name} brandProfile={project.brandProfile} />

        <AccountManager projectId={project.id} accounts={project.accounts} />

        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-text">内容任务</h2>
              <p className="mt-2 text-sm text-muted">内容任务模块已经接入，可用于创建、编辑和生成内容初稿。</p>
            </div>
            <div className="flex gap-3">
              <Link
                href={`/projects/${project.id}/tasks`}
                className="rounded-2xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
              >
                查看全部任务
              </Link>
              <Link href={`/projects/${project.id}/tasks`} className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white">
                新建任务
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <MetricCard label="当前任务数" value={tasks.pagination.total} />
            <MetricCard label="已关联账号" value={project.accounts.length} />
            <MetricCard label="可用版本" value={project.contentTaskCount} />
          </div>
        </section>
      </div>
    </AppShell>
  );
}

async function getProjectDetail(id: string): Promise<ProjectDetail | null> {
  const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
    cache: 'no-store'
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`加载项目详情失败：${response.status}`);
  }

  const payload = (await response.json()) as { success: boolean; data: ProjectDetail };
  return payload.data;
}

async function getProjectTasks(id: string): Promise<{ items: TaskItem[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }> {
  const response = await fetch(`${API_BASE_URL}/projects/${id}/content-tasks`, {
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`加载内容任务失败：${response.status}`);
  }

  const payload = (await response.json()) as {
    success: boolean;
    data: { items: TaskItem[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
  };
  return payload.data;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-3xl border border-border bg-page p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-text">{value}</p>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-border bg-page p-4">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-2 text-sm font-semibold leading-6 text-text">{value}</p>
    </div>
  );
}

function Tag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'muted' }) {
  const className =
    tone === 'success'
      ? 'bg-emerald-50 text-emerald-700'
      : tone === 'muted'
        ? 'bg-slate-100 text-slate-600'
        : 'bg-primary/10 text-primary';

  return <span className={`rounded-full px-3 py-1 ${className}`}>{children}</span>;
}

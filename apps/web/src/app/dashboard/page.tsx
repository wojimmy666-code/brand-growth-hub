import Link from 'next/link';
import type { ReactNode } from 'react';
import { RecentProjectsPanel } from '@/components/dashboard/recent-projects-panel';
import { AppShell } from '@/components/layout/app-shell';

type ProjectSummary = {
  id: string;
  name: string;
  status: 'active' | 'archived';
  accountCount: number;
  contentTaskCount: number;
  calendarItemCount: number;
  industry?: string | null;
  updatedAt: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const featuredProject = await getFeaturedProject();

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        {featuredProject ? (
          <section className="rounded-card border border-primary/20 bg-gradient-to-br from-primary/10 via-white to-white p-6 shadow-card">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-sm font-bold text-primary">示范项目欢迎面板</p>
                <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-text">{featuredProject.name}</h1>
                <p className="mt-4 text-base leading-7 text-muted">
                  当前只有一个可用项目，建议直接从这里进入项目详情、内容任务和内容日历，作为本地开发的主入口。
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                  {featuredProject.industry ? <Tag>{featuredProject.industry}</Tag> : null}
                  <Tag tone={featuredProject.status === 'active' ? 'success' : 'muted'}>
                    {featuredProject.status === 'active' ? '进行中' : '已归档'}
                  </Tag>
                </div>
              </div>

              <div className="grid min-w-[280px] grid-cols-3 gap-3">
                <MetricCard label="账号" value={featuredProject.accountCount} />
                <MetricCard label="任务" value={featuredProject.contentTaskCount} />
                <MetricCard label="日历" value={featuredProject.calendarItemCount} />
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <Link
                href={`/projects/${featuredProject.id}`}
                className="rounded-3xl border border-border bg-white px-5 py-4 text-center text-sm font-bold text-text shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                进入项目详情
              </Link>
              <Link
                href={`/projects/${featuredProject.id}/tasks`}
                className="rounded-3xl border border-border bg-white px-5 py-4 text-center text-sm font-bold text-text shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                打开内容任务
              </Link>
              <Link
                href={`/projects/${featuredProject.id}/calendar`}
                className="rounded-3xl bg-text px-5 py-4 text-center text-sm font-bold text-white shadow-lg shadow-text/20 transition hover:-translate-y-0.5 hover:bg-primary hover:shadow-xl"
              >
                打开内容日历
              </Link>
            </div>
          </section>
        ) : null}

        {featuredProject ? (
          <section className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="rounded-card border border-border bg-white p-6 shadow-card">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-primary">继续上次工作</p>
                  <h2 className="mt-2 text-2xl font-extrabold text-text">直接进入当前项目主链路</h2>
                </div>
                <Tag tone="success">本地可用</Tag>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <QuickStartCard href={`/projects/${featuredProject.id}`} title="项目详情" description="查看品牌信息、账号和任务总览" />
                <QuickStartCard href={`/projects/${featuredProject.id}/tasks`} title="内容任务" description="创建、生成和编辑内容任务" />
                <QuickStartCard
                  href={`/projects/${featuredProject.id}/calendar`}
                  title="内容日历"
                  description="安排发布时间和日历排期"
                  featured
                />
              </div>
            </div>

            <div className="rounded-card border border-border bg-white p-6 shadow-card">
              <p className="text-sm font-bold text-primary">当前状态</p>
              <h2 className="mt-2 text-2xl font-extrabold text-text">单项目启动模式</h2>
              <div className="mt-5 grid gap-3">
                <StatusRow label="当前项目" value={featuredProject.name} />
                <StatusRow label="项目 ID" value={featuredProject.id} />
                <StatusRow label="账号数量" value={String(featuredProject.accountCount)} />
                <StatusRow label="任务数量" value={String(featuredProject.contentTaskCount)} />
                <StatusRow label="日历数量" value={String(featuredProject.calendarItemCount)} />
              </div>
              <div className="mt-5 rounded-3xl bg-page p-4 text-sm leading-6 text-muted">
                适合本地开发时直接作为入口使用，不需要先从列表页再找项目。
              </div>
            </div>
          </section>
        ) : null}

        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-bold text-primary">MVP 工作台</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-text">全品牌营销运营工作台</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-muted">
              当前架构先完成后台基础布局，后续接入真实项目、内容、日历和 AI 复盘数据。
            </p>
          </div>
          <button className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary">
            创建内容任务
          </button>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-card border border-border bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-text">本周运营概览</h2>
              <span className="text-sm text-muted">MVP 占位数据</span>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-4">
              {[
                ['内容任务', '128', '+18%'],
                ['已发布', '46', '+9%'],
                ['待生成', '12', '-4%'],
                ['待复盘', '8', '+2%']
              ].map(([label, value, change]) => (
                <div key={label} className="rounded-3xl border border-border bg-page p-4">
                  <p className="text-sm text-muted">{label}</p>
                  <p className="mt-3 text-3xl font-extrabold text-text">{value}</p>
                  <p className="mt-2 text-sm font-semibold text-success">{change}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card bg-gradient-to-br from-[#111827] to-[#26324A] p-6 text-white shadow-card">
            <p className="text-sm font-semibold text-white/70">AI 成本中心</p>
            <h2 className="mt-4 text-3xl font-extrabold">MVP 暂未启用</h2>
            <p className="mt-4 text-sm leading-6 text-white/70">
              基础架构已预留 `ai_call_logs`、provider、model_name 和 cost 字段，后续可接入成本统计。
            </p>
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[0.9fr_1.4fr_0.8fr]">
          <RecentProjectsPanel
            fallbackProject={
              featuredProject
                ? {
                    id: featuredProject.id,
                    name: featuredProject.name,
                    industry: featuredProject.industry,
                    status: featuredProject.status,
                    accountCount: featuredProject.accountCount,
                    contentTaskCount: featuredProject.contentTaskCount,
                    calendarItemCount: featuredProject.calendarItemCount,
                    href: `/projects/${featuredProject.id}`,
                    updatedAt: featuredProject.updatedAt
                  }
                : null
            }
          />

          <div className="rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-text">内容生产流水线</h2>
            <div className="mt-5 grid gap-4">
              {[
                ['项目资料', '品牌资料、产品服务、素材包、竞品信息'],
                ['内容策划', '选题池、内容矩阵、平台适配、爆款假设'],
                ['AI 生成', '文案、脚本、分镜、图片 / 视频提示词'],
                ['发布复盘', '日历排期、数据录入、AI 复盘建议']
              ].map(([title, description], index) => (
                <div key={title} className="rounded-3xl border border-border p-5">
                  <p className="text-sm font-bold text-primary">0{index + 1}</p>
                  <h3 className="mt-2 font-bold text-text">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-border bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-text">交接提示</h2>
            <div className="mt-5 rounded-3xl bg-page p-5 text-sm leading-7 text-muted">
              基础架构完成后，下一阶段应先实现 Project、BrandProfile、Prompt 和 AI Gateway，不要先做成本中心或 Agent。
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

async function getFeaturedProject(): Promise<ProjectSummary | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/projects?page=1&pageSize=1`, {
      cache: 'no-store'
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      success: boolean;
      data: {
        items: ProjectSummary[];
      };
    };

    return payload.data.items[0] ?? null;
  } catch {
    return null;
  }
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-page px-4 py-3 text-center">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-lg font-extrabold text-text">{value}</p>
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

function QuickStartCard({
  href,
  title,
  description,
  featured = false
}: {
  href: string;
  title: string;
  description: string;
  featured?: boolean;
}) {
  return (
    <Link
      href={href}
      className={[
        'group rounded-3xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md',
        featured ? 'border-text bg-text text-white' : 'border-border bg-page text-text'
      ].join(' ')}
    >
      <p className={featured ? 'text-xs font-bold text-white/70' : 'text-xs font-bold text-primary'}>主入口</p>
      <h3 className="mt-3 text-lg font-bold">{title}</h3>
      <p className={featured ? 'mt-2 text-sm leading-6 text-white/80' : 'mt-2 text-sm leading-6 text-muted'}>{description}</p>
      <div className={featured ? 'mt-4 text-sm font-bold text-white' : 'mt-4 text-sm font-bold text-primary'}>立即进入</div>
    </Link>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-page px-4 py-3">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-bold text-text">{value}</span>
    </div>
  );
}

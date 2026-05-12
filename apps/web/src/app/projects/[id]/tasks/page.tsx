import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectVisitTracker } from '@/components/dashboard/project-visit-tracker';
import { AppShell } from '@/components/layout/app-shell';
import { ContentTaskManager, type TaskItem } from '@/components/projects/content-task-manager';

type ProjectSummary = {
  id: string;
  name: string;
  industry?: string | null;
  status: 'active' | 'archived';
  accountCount: number;
  contentTaskCount: number;
  calendarItemCount: number;
  updatedAt: string;
  accounts: Array<{
    id: string;
    platform: string;
    accountName: string;
  }>;
};

type TaskPageData = {
  items: TaskItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

type SearchParams = Record<string, string | string[] | undefined>;

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';
export const dynamic = 'force-dynamic';

export default async function ProjectTasksPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<SearchParams>;
}) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const [project, tasks] = await Promise.all([getProjectSummary(id), getProjectTasks(id, query)]);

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
        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm">
                <Link href={`/projects/${id}`} className="font-semibold text-primary">
                  返回项目详情
                </Link>
                <span className="text-muted">/</span>
                <span className="text-muted">内容任务</span>
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-text">{project.name}</h1>
              <p className="mt-2 text-sm text-muted">围绕项目下的账号和品牌画像创建、生成和管理内容任务。</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center text-sm lg:grid-cols-3">
              <Metric label="账号" value={project.accounts.length} />
              <Metric label="任务" value={tasks.pagination.total} />
              <Metric label="页码" value={tasks.pagination.page} />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/projects/${project.id}/calendar`}
              className="rounded-2xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
            >
              内容日历
            </Link>
            <Link
              href={`/projects/${project.id}/tasks`}
              className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white"
            >
              刷新任务
            </Link>
          </div>
        </section>

        <FilterBar
          projectId={project.id}
          accounts={project.accounts}
          current={query}
          total={tasks.pagination.total}
          page={tasks.pagination.page}
          totalPages={tasks.pagination.totalPages}
        />

        <ContentTaskManager projectId={project.id} projectName={project.name} tasks={tasks.items} accounts={project.accounts} />
      </div>
    </AppShell>
  );
}

async function getProjectSummary(id: string): Promise<ProjectSummary | null> {
  const response = await fetch(`${API_BASE_URL}/projects/${id}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`加载项目失败：${response.status}`);
  }
  const payload = (await response.json()) as { success: boolean; data: ProjectSummary };
  return payload.data;
}

async function getProjectTasks(id: string, query: SearchParams): Promise<TaskPageData> {
  const search = new URLSearchParams();
  const mapping: Array<[string, string | string[] | undefined]> = [
    ['keyword', query.keyword],
    ['accountId', query.accountId],
    ['platform', query.platform],
    ['contentType', query.contentType],
    ['status', query.status],
    ['publishStatus', query.publishStatus],
    ['approvalStatus', query.approvalStatus],
    ['page', query.page],
    ['pageSize', query.pageSize]
  ];

  for (const [key, value] of mapping) {
    if (Array.isArray(value)) {
      if (value[0]) search.set(key, value[0]);
      continue;
    }

    if (value) {
      search.set(key, value);
    }
  }

  const response = await fetch(`${API_BASE_URL}/projects/${id}/content-tasks?${search.toString()}`, {
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`加载内容任务失败：${response.status}`);
  }

  const payload = (await response.json()) as { success: boolean; data: TaskPageData };
  return payload.data;
}

function FilterBar({
  projectId,
  accounts,
  current,
  total,
  page,
  totalPages
}: {
  projectId: string;
  accounts: ProjectSummary['accounts'];
  current: SearchParams;
  total: number;
  page: number;
  totalPages: number;
}) {
  const currentKeyword = toText(current.keyword);
  const currentAccountId = toText(current.accountId);
  const currentPlatform = toText(current.platform);
  const currentContentType = toText(current.contentType);
  const currentStatus = toText(current.status);
  const currentPublishStatus = toText(current.publishStatus);
  const currentApprovalStatus = toText(current.approvalStatus);

  return (
    <section className="rounded-card border border-border bg-white p-6 shadow-card">
      <form className="grid gap-4 xl:grid-cols-7" method="get">
        <input type="hidden" name="page" value="1" />
        <div className="xl:col-span-2">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">搜索</span>
            <input
              name="keyword"
              defaultValue={currentKeyword}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="标题 / 主题 / 要求"
            />
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">账号</span>
            <select name="accountId" defaultValue={currentAccountId} className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none">
              <option value="">全部</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.platform} / {account.accountName}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">平台</span>
            <input
              name="platform"
              defaultValue={currentPlatform}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="xiaohongshu"
            />
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">类型</span>
            <input
              name="contentType"
              defaultValue={currentContentType}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="post / video"
            />
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">状态</span>
            <select name="status" defaultValue={currentStatus} className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none">
              <option value="">全部</option>
              <option value="draft">draft</option>
              <option value="planning">planning</option>
              <option value="generated">generated</option>
              <option value="editing">editing</option>
              <option value="ready">ready</option>
              <option value="published">published</option>
              <option value="reviewed">reviewed</option>
              <option value="archived">archived</option>
            </select>
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">发布</span>
            <select
              name="publishStatus"
              defaultValue={currentPublishStatus}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
            >
              <option value="">全部</option>
              <option value="not_published">not_published</option>
              <option value="scheduled">scheduled</option>
              <option value="published">published</option>
              <option value="failed">failed</option>
            </select>
          </label>
        </div>
        <div>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-text">审批</span>
            <select
              name="approvalStatus"
              defaultValue={currentApprovalStatus}
              className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
            >
              <option value="">全部</option>
              <option value="not_required">not_required</option>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
            </select>
          </label>
        </div>

        <div className="flex items-end gap-3 xl:col-span-7">
          <button type="submit" className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white">
            应用筛选
          </button>
          <Link href={`/projects/${projectId}/tasks`} className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text">
            清空筛选
          </Link>
          <div className="ml-auto text-sm text-muted">
            第 {page} / {totalPages} 页，共 {total} 条
          </div>
        </div>
      </form>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-page px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-text">{value}</p>
    </div>
  );
}

function toText(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

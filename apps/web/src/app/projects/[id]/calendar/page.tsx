import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectVisitTracker } from '@/components/dashboard/project-visit-tracker';
import { AppShell } from '@/components/layout/app-shell';
import { CalendarItemManager, type CalendarItem } from '@/components/projects/calendar-item-manager';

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

type TaskOption = {
  id: string;
  title?: string | null;
  platform?: string | null;
  accountId?: string | null;
};

type CalendarPageData = {
  items: CalendarItem[];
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

export default async function ProjectCalendarPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<SearchParams>;
}) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const project = await getProjectSummary(id);

  if (!project) {
    notFound();
  }

  const [tasks, calendar] = await Promise.all([getProjectTasks(id), getCalendarItems(id, query)]);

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
                <span className="text-muted">内容日历</span>
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-text">{project.name}</h1>
              <p className="mt-2 text-sm text-muted">把内容任务落到具体日期和发布时间，形成排期闭环。</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <Metric label="账号" value={project.accounts.length} />
              <Metric label="任务" value={tasks.pagination.total} />
              <Metric label="日历" value={calendar.pagination.total} />
            </div>
          </div>
        </section>

        <CalendarItemManager
          projectId={project.id}
          projectName={project.name}
          items={calendar.items}
          accounts={project.accounts}
          tasks={tasks.items}
        />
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

async function getProjectTasks(id: string): Promise<{ items: TaskOption[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }> {
  const response = await fetch(`${API_BASE_URL}/projects/${id}/content-tasks?pageSize=100`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`加载任务失败：${response.status}`);
  }
  const payload = (await response.json()) as {
    success: boolean;
    data: { items: TaskOption[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
  };
  return payload.data;
}

async function getCalendarItems(id: string, query: SearchParams): Promise<CalendarPageData> {
  const search = new URLSearchParams();
  const entries: Array<[string, string | string[] | undefined]> = [
    ['keyword', query.keyword],
    ['accountId', query.accountId],
    ['contentTaskId', query.contentTaskId],
    ['status', query.status],
    ['page', query.page],
    ['pageSize', query.pageSize]
  ];

  for (const [key, value] of entries) {
    if (Array.isArray(value)) {
      if (value[0]) search.set(key, value[0]);
      continue;
    }
    if (value) search.set(key, value);
  }

  const response = await fetch(`${API_BASE_URL}/projects/${id}/calendar-items?${search.toString()}`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`加载日历失败：${response.status}`);
  }

  const payload = (await response.json()) as { success: boolean; data: CalendarPageData };
  return payload.data;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-page px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-text">{value}</p>
    </div>
  );
}

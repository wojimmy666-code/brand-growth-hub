import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { ContentTaskDetailPanel } from '@/components/projects/content-task-detail-panel';

type ProjectSummary = {
  id: string;
  name: string;
};

type TaskDetail = {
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
  currentVersion?: {
    id: string;
    contentTaskId: string;
    versionNo: number;
    versionType: string;
    title?: string | null;
    body?: string | null;
    script?: string | null;
    storyboard?: unknown;
    imagePrompts?: unknown;
    videoPrompts?: unknown;
    hashtags?: string[];
    cta?: string | null;
    aiRawOutput?: unknown;
    humanEditedOutput?: unknown;
    isCurrent: boolean;
    createdBy?: string | null;
    createdAt: string;
  } | null;
  versions: Array<{
    id: string;
    contentTaskId: string;
    versionNo: number;
    versionType: string;
    title?: string | null;
    body?: string | null;
    script?: string | null;
    storyboard?: unknown;
    imagePrompts?: unknown;
    videoPrompts?: unknown;
    hashtags?: string[];
    cta?: string | null;
    aiRawOutput?: unknown;
    humanEditedOutput?: unknown;
    isCurrent: boolean;
    createdBy?: string | null;
    createdAt: string;
  }>;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';
export const dynamic = 'force-dynamic';

export default async function ContentTaskDetailPage({
  params
}: {
  params: Promise<{ id: string; taskId: string }>;
}) {
  const { id, taskId } = await params;
  const [project, task] = await Promise.all([getProjectSummary(id), getTaskDetail(id, taskId)]);

  if (!project || !task) {
    notFound();
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm">
                <Link href={`/projects/${id}/tasks`} className="font-semibold text-primary">
                  返回内容任务
                </Link>
                <span className="text-muted">/</span>
                <span className="text-muted">任务详情</span>
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-text">{task.title || '未命名任务'}</h1>
              <p className="mt-2 text-sm text-muted">{project.name}</p>
            </div>
          </div>
        </section>

        <ContentTaskDetailPanel projectId={id} task={task} />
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

async function getTaskDetail(projectId: string, taskId: string): Promise<TaskDetail | null> {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/content-tasks/${taskId}`, {
    cache: 'no-store'
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`加载任务详情失败：${response.status}`);
  }

  const payload = (await response.json()) as { success: boolean; data: TaskDetail };
  return payload.data;
}

'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type TaskVersion = {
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
  currentVersion?: TaskVersion | null;
  versions: TaskVersion[];
};

type Props = {
  projectId: string;
  task: TaskDetail;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

export function ContentTaskDetailPanel({ projectId, task: initialTask }: Props) {
  const router = useRouter();
  const [task, setTask] = useState(initialTask);
  const [switchingVersionId, setSwitchingVersionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function activateVersion(versionId: string) {
    setSwitchingVersionId(versionId);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/projects/${projectId}/content-tasks/${task.id}/versions/${versionId}/activate`,
        {
          method: 'POST'
        }
      );

      if (!response.ok) {
        throw new Error(`切换版本失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: { task: TaskDetail; version: TaskVersion } };
      setTask(payload.data.task);
      router.refresh();
    } catch (activateError) {
      setError(activateError instanceof Error ? activateError.message : '切换版本失败');
    } finally {
      setSwitchingVersionId(null);
    }
  }

  return (
    <div className="grid gap-6">
      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

      <section className="rounded-card border border-border bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              {task.platform || '未指定平台'}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-text">{task.title || '未命名任务'}</h2>
            <p className="mt-3 text-sm text-muted">{task.topic || '暂无主题'}</p>
          </div>
          <div className="flex gap-2">
            <Tag tone={task.status === 'published' ? 'success' : task.status === 'archived' ? 'muted' : 'default'}>{task.status}</Tag>
            <Tag tone={task.publishStatus === 'published' ? 'success' : 'default'}>{task.publishStatus}</Tag>
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Meta label="内容类型" value={task.contentType || '未填写'} />
          <Meta label="内容目标" value={task.contentGoal || '未填写'} />
          <Meta label="关联账号" value={task.account?.accountName || '未关联'} />
          <Meta label="计划发布时间" value={task.plannedPublishAt ? formatDate(task.plannedPublishAt) : '未设置'} />
        </div>

        <div className="mt-5 rounded-3xl border border-border bg-page p-4">
          <h3 className="text-sm font-bold text-text">任务要求</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted">{task.requirement || '暂无任务要求'}</p>
        </div>
      </section>

      <section className="rounded-card border border-border bg-white p-6 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold text-text">版本历史</h3>
          <span className="text-sm text-muted">共 {task.versions.length} 个版本</span>
        </div>

        <div className="mt-4 grid gap-3">
          {task.versions.length ? (
            task.versions.map((version) => (
              <article
                key={version.id}
                className={`rounded-3xl border p-4 ${version.isCurrent ? 'border-primary bg-primary/5' : 'border-border bg-page'}`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-bold text-text">v{version.versionNo}</h4>
                      <Tag tone={version.isCurrent ? 'success' : 'default'}>
                        {version.isCurrent ? '当前版本' : version.versionType}
                      </Tag>
                    </div>
                    <p className="mt-1 text-sm text-muted">{version.title || '未命名版本'}</p>
                    <p className="mt-1 text-xs text-muted">{formatDate(version.createdAt)}</p>
                  </div>
                  <button
                    onClick={() => void activateVersion(version.id)}
                    disabled={switchingVersionId === version.id || version.isCurrent}
                    className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {switchingVersionId === version.id ? '切换中...' : version.isCurrent ? '已当前' : '设为当前'}
                  </button>
                </div>

                <div className="mt-4 grid gap-3 text-sm text-muted">
                  <p className="whitespace-pre-wrap leading-6">{version.body || version.script || '暂无正文内容'}</p>
                  {version.script ? (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Script</p>
                      <p className="mt-2 whitespace-pre-wrap leading-6">{version.script}</p>
                    </div>
                  ) : null}
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-border bg-page p-8 text-center text-sm text-muted">
              暂无版本记录
            </div>
          )}
        </div>
      </section>

      {task.currentVersion ? (
        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-text">当前版本内容</h3>
            <span className="text-sm text-muted">v{task.currentVersion.versionNo}</span>
          </div>
          <div className="mt-4 grid gap-4 text-sm text-muted">
            <p className="whitespace-pre-wrap leading-7">{task.currentVersion.body || '暂无正文'}</p>
            {task.currentVersion.script ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Script</p>
                <p className="mt-2 whitespace-pre-wrap leading-7">{task.currentVersion.script}</p>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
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

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${className}`}>{children}</span>;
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

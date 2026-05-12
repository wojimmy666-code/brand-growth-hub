'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountOption = {
  id: string;
  platform: string;
  accountName: string;
};

type TaskVersionSummary = {
  id: string;
  versionNo: number;
  versionType: string;
  title?: string | null;
  isCurrent: boolean;
  createdAt: string;
};

type TaskVersionDetail = TaskVersionSummary & {
  contentTaskId: string;
  body?: string | null;
  script?: string | null;
  storyboard?: unknown;
  imagePrompts?: unknown;
  videoPrompts?: unknown;
  hashtags?: string[];
  cta?: string | null;
  aiRawOutput?: unknown;
  humanEditedOutput?: unknown;
  createdBy?: string | null;
};

export type TaskItem = {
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
  currentVersion?: TaskVersionSummary | null;
};

type TaskDetail = TaskItem & {
  project: {
    id: string;
    name: string;
    industry?: string | null;
    description?: string | null;
    targetCustomer?: string | null;
    mainProducts?: string | null;
    brandKeywords?: string | null;
  };
  versions: TaskVersionDetail[];
  currentVersion?: TaskVersionDetail | null;
};

type TaskFormState = {
  accountId: string;
  platform: string;
  contentType: string;
  contentGoal: string;
  title: string;
  topic: string;
  targetAudience: string;
  requirement: string;
  plannedPublishAt: string;
  status: 'draft' | 'planning' | 'generated' | 'editing' | 'ready' | 'published' | 'reviewed' | 'archived';
  publishStatus: 'not_published' | 'scheduled' | 'published' | 'failed';
  approvalStatus: 'not_required' | 'pending' | 'approved' | 'rejected';
};

type Props = {
  projectId: string;
  projectName: string;
  tasks: TaskItem[];
  accounts: AccountOption[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

const emptyForm: TaskFormState = {
  accountId: '',
  platform: '',
  contentType: 'post',
  contentGoal: 'brand_awareness',
  title: '',
  topic: '',
  targetAudience: '',
  requirement: '',
  plannedPublishAt: '',
  status: 'draft',
  publishStatus: 'not_published',
  approvalStatus: 'not_required'
};

export function ContentTaskManager({ projectId, projectName, tasks: initialTasks, accounts }: Props) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [saving, setSaving] = useState(false);
  const [generatingTaskId, setGeneratingTaskId] = useState<string | null>(null);
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(null);
  const [viewingTask, setViewingTask] = useState<TaskDetail | null>(null);
  const [viewingLoading, setViewingLoading] = useState(false);
  const [switchingVersionId, setSwitchingVersionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewingError, setViewingError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [form, setForm] = useState<TaskFormState>(emptyForm);

  const editingTask = useMemo(() => tasks.find((item) => item.id === editingTaskId) ?? null, [tasks, editingTaskId]);

  function openCreateModal() {
    setEditingTaskId(null);
    setForm(emptyForm);
    setIsOpen(true);
    setError(null);
  }

  function openEditModal(task: TaskItem) {
    setEditingTaskId(task.id);
    setForm({
      accountId: task.accountId ?? '',
      platform: task.platform ?? '',
      contentType: task.contentType ?? '',
      contentGoal: task.contentGoal ?? '',
      title: task.title ?? '',
      topic: task.topic ?? '',
      targetAudience: task.targetAudience ?? '',
      requirement: task.requirement ?? '',
      plannedPublishAt: toDatetimeLocal(task.plannedPublishAt ?? ''),
      status: normalizeTaskStatus(task.status),
      publishStatus: normalizePublishStatus(task.publishStatus),
      approvalStatus: normalizeApprovalStatus(task.approvalStatus)
    });
    setIsOpen(true);
    setError(null);
  }

  async function openTaskDetail(taskId: string) {
    setViewingTaskId(taskId);
    setViewingTask(null);
    setViewingError(null);
    setViewingLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/content-tasks/${taskId}`, {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(`加载版本信息失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: TaskDetail };
      setViewingTask(payload.data);
    } catch (detailError) {
      setViewingError(detailError instanceof Error ? detailError.message : '加载版本信息失败');
    } finally {
      setViewingLoading(false);
    }
  }

  async function saveTask() {
    setSaving(true);
    setError(null);

    try {
      const isEditing = Boolean(editingTaskId);
      const response = await fetch(
        isEditing
          ? `${API_BASE_URL}/projects/${projectId}/content-tasks/${editingTaskId}`
          : `${API_BASE_URL}/projects/${projectId}/content-tasks`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            accountId: form.accountId || undefined,
            platform: form.platform || undefined,
            contentType: form.contentType || undefined,
            contentGoal: form.contentGoal || undefined,
            title: form.title || undefined,
            topic: form.topic || undefined,
            targetAudience: form.targetAudience || undefined,
            requirement: form.requirement || undefined,
            plannedPublishAt: form.plannedPublishAt ? new Date(form.plannedPublishAt).toISOString() : undefined,
            status: form.status,
            publishStatus: form.publishStatus,
            approvalStatus: form.approvalStatus
          })
        }
      );

      if (!response.ok) {
        throw new Error(`保存内容任务失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: TaskItem };
      const nextTask = payload.data;

      setTasks((current) => {
        if (isEditing) {
          return current.map((item) => (item.id === nextTask.id ? nextTask : item));
        }

        return [nextTask, ...current];
      });

      setIsOpen(false);
      setEditingTaskId(null);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存内容任务失败');
    } finally {
      setSaving(false);
    }
  }

  async function generateTask(taskId: string) {
    setGeneratingTaskId(taskId);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/content-tasks/${taskId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          taskType: 'content_plan'
        })
      });

      if (!response.ok) {
        throw new Error(`生成内容失败：${response.status}`);
      }

      router.refresh();
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : '生成内容失败');
    } finally {
      setGeneratingTaskId(null);
    }
  }

  async function activateVersion(taskId: string, versionId: string) {
    setSwitchingVersionId(versionId);
    setViewingError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/projects/${projectId}/content-tasks/${taskId}/versions/${versionId}/activate`,
        {
          method: 'POST'
        }
      );

      if (!response.ok) {
        throw new Error(`切换版本失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: TaskDetail };
      setViewingTask(payload.data);
      setTasks((current) => current.map((item) => (item.id === payload.data.id ? payload.data : item)));
      router.refresh();
    } catch (activateError) {
      setViewingError(activateError instanceof Error ? activateError.message : '切换版本失败');
    } finally {
      setSwitchingVersionId(null);
    }
  }

  return (
    <section className="rounded-card border border-border bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text">内容任务</h2>
          <p className="mt-2 text-sm text-muted">围绕项目 {projectName} 组织内容选题、生成与发布准备。</p>
        </div>
        <button onClick={openCreateModal} className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white">
          新建任务
        </button>
      </div>

      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

      {tasks.length ? (
        <div className="mt-5 grid gap-3 xl:grid-cols-2">
          {tasks.map((task) => (
            <article key={task.id} className="rounded-3xl border border-border bg-page p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {task.platform || '未指定平台'}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-text">{task.title || '未命名任务'}</h3>
                </div>
                <TaskTag tone={task.status === 'published' ? 'success' : task.status === 'archived' ? 'muted' : 'default'}>
                  {task.status}
                </TaskTag>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-muted">
                <p>内容类型：{task.contentType || '未填写'}</p>
                <p>内容目标：{task.contentGoal || '未填写'}</p>
                <p>关联账号：{task.account?.accountName || '未关联'}</p>
                <p>计划发布时间：{task.plannedPublishAt ? formatDate(task.plannedPublishAt) : '未设置'}</p>
                <p>当前版本：{task.currentVersion?.title || `v${task.currentVersion?.versionNo ?? 0}` || '暂无'}</p>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => openEditModal(task)}
                  className="flex-1 rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                >
                  编辑
                </button>
                <button
                  onClick={() => void openTaskDetail(task.id)}
                  className="flex-1 rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                >
                  版本
                </button>
                <button
                  onClick={() => void generateTask(task.id)}
                  disabled={generatingTaskId === task.id}
                  className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {generatingTaskId === task.id ? '生成中...' : '生成内容'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-3xl border border-dashed border-border bg-page p-8 text-center">
          <p className="text-sm font-semibold text-text">还没有内容任务</p>
          <p className="mt-2 text-sm leading-6 text-muted">先创建一个任务，让内容生产流程从这里开始。</p>
        </div>
      )}

      {isOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-2xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-text">{editingTask ? '编辑内容任务' : '新建内容任务'}</h3>
                <p className="mt-2 text-sm text-muted">为 {projectName} 创建一条可生成、可编辑、可发布的内容任务。</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="rounded-full border border-border px-3 py-1 text-sm">
                关闭
              </button>
            </div>

            <div className="mt-6 grid gap-4 overflow-y-auto pb-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="关联账号">
                  <select
                    value={form.accountId}
                    onChange={(event) => setForm({ ...form, accountId: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  >
                    <option value="">未关联</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.platform} / {account.accountName}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="平台">
                  <input
                    value={form.platform}
                    onChange={(event) => setForm({ ...form, platform: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="xiaohongshu / douyin / wechat"
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="内容类型">
                  <input
                    value={form.contentType}
                    onChange={(event) => setForm({ ...form, contentType: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="post / video / script"
                  />
                </Field>
                <Field label="内容目标">
                  <input
                    value={form.contentGoal}
                    onChange={(event) => setForm({ ...form, contentGoal: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="brand_awareness / conversion"
                  />
                </Field>
              </div>

              <Field label="任务标题">
                <input
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：小红书种草笔记"
                />
              </Field>
              <Field label="主题">
                <input
                  value={form.topic}
                  onChange={(event) => setForm({ ...form, topic: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：秋季护肤"
                />
              </Field>
              <Field label="目标受众">
                <textarea
                  value={form.targetAudience}
                  onChange={(event) => setForm({ ...form, targetAudience: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：18-30 岁女性用户"
                />
              </Field>
              <Field label="任务要求">
                <textarea
                  value={form.requirement}
                  onChange={(event) => setForm({ ...form, requirement: event.target.value })}
                  className="min-h-32 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：突出成分、控制字数、避免绝对化表达"
                />
              </Field>
              <Field label="计划发布时间">
                <input
                  type="datetime-local"
                  value={form.plannedPublishAt}
                  onChange={(event) => setForm({ ...form, plannedPublishAt: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-3">
                <Field label="任务状态">
                  <select
                    value={form.status}
                    onChange={(event) => setForm({ ...form, status: event.target.value as TaskFormState['status'] })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  >
                    <option value="draft">draft</option>
                    <option value="planning">planning</option>
                    <option value="generated">generated</option>
                    <option value="editing">editing</option>
                    <option value="ready">ready</option>
                    <option value="published">published</option>
                    <option value="reviewed">reviewed</option>
                    <option value="archived">archived</option>
                  </select>
                </Field>
                <Field label="发布状态">
                  <select
                    value={form.publishStatus}
                    onChange={(event) =>
                      setForm({ ...form, publishStatus: event.target.value as TaskFormState['publishStatus'] })
                    }
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  >
                    <option value="not_published">not_published</option>
                    <option value="scheduled">scheduled</option>
                    <option value="published">published</option>
                    <option value="failed">failed</option>
                  </select>
                </Field>
                <Field label="审批状态">
                  <select
                    value={form.approvalStatus}
                    onChange={(event) =>
                      setForm({ ...form, approvalStatus: event.target.value as TaskFormState['approvalStatus'] })
                    }
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  >
                    <option value="not_required">not_required</option>
                    <option value="pending">pending</option>
                    <option value="approved">approved</option>
                    <option value="rejected">rejected</option>
                  </select>
                </Field>
              </div>
            </div>

            <div className="mt-auto flex gap-3 border-t border-border pt-4">
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
              >
                取消
              </button>
              <button
                onClick={() => void saveTask()}
                disabled={saving}
                className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? '保存中...' : '保存任务'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {viewingTaskId ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-3xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-text">版本历史</h3>
                <p className="mt-2 text-sm text-muted">查看任务当前版本和历史版本，并可一键切换当前版本。</p>
              </div>
              <button
                onClick={() => {
                  setViewingTaskId(null);
                  setViewingTask(null);
                  setViewingError(null);
                }}
                className="rounded-full border border-border px-3 py-1 text-sm"
              >
                关闭
              </button>
            </div>

            <div className="mt-5 flex-1 overflow-y-auto pb-6">
              {viewingLoading ? (
                <div className="rounded-3xl border border-dashed border-border bg-page p-8 text-center text-sm text-muted">
                  正在加载版本历史...
                </div>
              ) : null}

              {viewingError ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{viewingError}</p> : null}

              {viewingTask ? (
                <div className="grid gap-5">
                  <section className="rounded-3xl border border-border bg-page p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                          {viewingTask.platform || '未指定平台'}
                        </p>
                        <h4 className="mt-1 text-lg font-bold text-text">{viewingTask.title || '未命名任务'}</h4>
                      </div>
                      <TaskTag tone={viewingTask.status === 'published' ? 'success' : viewingTask.status === 'archived' ? 'muted' : 'default'}>
                        {viewingTask.status}
                      </TaskTag>
                    </div>
                    <div className="mt-4 grid gap-2 text-sm text-muted md:grid-cols-2">
                      <p>内容类型：{viewingTask.contentType || '未填写'}</p>
                      <p>内容目标：{viewingTask.contentGoal || '未填写'}</p>
                      <p>关联账号：{viewingTask.account?.accountName || '未关联'}</p>
                      <p>当前版本：{viewingTask.currentVersion ? `v${viewingTask.currentVersion.versionNo}` : '暂无'}</p>
                    </div>
                  </section>

                  <section className="rounded-3xl border border-border bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-base font-bold text-text">版本列表</h4>
                      <span className="text-sm text-muted">共 {viewingTask.versions.length} 个版本</span>
                    </div>
                    <div className="mt-4 grid gap-3">
                      {viewingTask.versions.length ? (
                        viewingTask.versions.map((version) => (
                          <article
                            key={version.id}
                            className={`rounded-3xl border p-4 ${
                              version.isCurrent ? 'border-primary bg-primary/5' : 'border-border bg-page'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h5 className="text-sm font-bold text-text">v{version.versionNo}</h5>
                                  <TaskTag tone={version.isCurrent ? 'success' : 'default'}>
                                    {version.isCurrent ? '当前版本' : version.versionType}
                                  </TaskTag>
                                </div>
                                <p className="mt-1 text-sm text-muted">{version.title || '未命名版本'}</p>
                                <p className="mt-1 text-xs text-muted">{formatDate(version.createdAt)}</p>
                              </div>
                              <button
                                onClick={() => void activateVersion(viewingTask.id, version.id)}
                                disabled={switchingVersionId === version.id || version.isCurrent}
                                className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {switchingVersionId === version.id ? '切换中...' : version.isCurrent ? '已当前' : '设为当前'}
                              </button>
                            </div>
                            <div className="mt-3 text-sm leading-6 text-muted">
                              <p className="line-clamp-3">{version.body || version.script || '暂无正文内容'}</p>
                            </div>
                          </article>
                        ))
                      ) : (
                        <div className="rounded-3xl border border-dashed border-border bg-page p-6 text-center text-sm text-muted">
                          暂无版本记录
                        </div>
                      )}
                    </div>
                  </section>

                  {viewingTask.currentVersion ? (
                    <section className="rounded-3xl border border-border bg-white p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="text-base font-bold text-text">当前版本内容</h4>
                        <span className="text-sm text-muted">v{viewingTask.currentVersion.versionNo}</span>
                      </div>
                      <div className="mt-4 grid gap-3 text-sm text-muted">
                        <p className="whitespace-pre-wrap leading-6">{viewingTask.currentVersion.body || '暂无正文'}</p>
                        {viewingTask.currentVersion.script ? (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Script</p>
                            <p className="mt-2 whitespace-pre-wrap leading-6">{viewingTask.currentVersion.script}</p>
                          </div>
                        ) : null}
                      </div>
                    </section>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-text">{label}</span>
      {children}
    </label>
  );
}

function TaskTag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'muted' }) {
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

function toDatetimeLocal(value: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function normalizeTaskStatus(value: string): TaskFormState['status'] {
  const allowed: TaskFormState['status'][] = ['draft', 'planning', 'generated', 'editing', 'ready', 'published', 'reviewed', 'archived'];
  return allowed.includes(value as TaskFormState['status']) ? (value as TaskFormState['status']) : 'draft';
}

function normalizePublishStatus(value: string): TaskFormState['publishStatus'] {
  const allowed: TaskFormState['publishStatus'][] = ['not_published', 'scheduled', 'published', 'failed'];
  return allowed.includes(value as TaskFormState['publishStatus']) ? (value as TaskFormState['publishStatus']) : 'not_published';
}

function normalizeApprovalStatus(value: string): TaskFormState['approvalStatus'] {
  const allowed: TaskFormState['approvalStatus'][] = ['not_required', 'pending', 'approved', 'rejected'];
  return allowed.includes(value as TaskFormState['approvalStatus']) ? (value as TaskFormState['approvalStatus']) : 'not_required';
}

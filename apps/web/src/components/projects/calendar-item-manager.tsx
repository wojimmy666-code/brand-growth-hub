'use client';

import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';

type AccountOption = {
  id: string;
  platform: string;
  accountName: string;
};

type TaskOption = {
  id: string;
  title?: string | null;
  platform?: string | null;
  accountId?: string | null;
};

export type CalendarItem = {
  id: string;
  projectId: string;
  accountId?: string | null;
  contentTaskId?: string | null;
  platform?: string | null;
  plannedDate: string;
  plannedTime?: string | null;
  status: 'planned' | 'scheduled' | 'published' | 'cancelled';
  note?: string | null;
  createdAt: string;
  updatedAt: string;
  account?: {
    id: string;
    platform: string;
    accountName: string;
  } | null;
  contentTask?: {
    id: string;
    title?: string | null;
    status: string;
  } | null;
};

type CalendarFormState = {
  accountId: string;
  contentTaskId: string;
  platform: string;
  plannedDate: string;
  plannedTime: string;
  status: 'planned' | 'scheduled' | 'published' | 'cancelled';
  note: string;
};

type Props = {
  projectId: string;
  projectName: string;
  items: CalendarItem[];
  accounts: AccountOption[];
  tasks: TaskOption[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

const emptyForm: CalendarFormState = {
  accountId: '',
  contentTaskId: '',
  platform: '',
  plannedDate: '',
  plannedTime: '',
  status: 'planned',
  note: ''
};

export function CalendarItemManager({ projectId, projectName, items: initialItems, accounts, tasks }: Props) {
  const [items, setItems] = useState(initialItems);
  const [isOpen, setIsOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<CalendarFormState>(emptyForm);

  const editingItem = useMemo(() => items.find((item) => item.id === editingItemId) ?? null, [items, editingItemId]);

  function openCreateModal() {
    setEditingItemId(null);
    setForm(emptyForm);
    setIsOpen(true);
    setError(null);
  }

  function openEditModal(item: CalendarItem) {
    setEditingItemId(item.id);
    setForm({
      accountId: item.accountId ?? '',
      contentTaskId: item.contentTaskId ?? '',
      platform: item.platform ?? '',
      plannedDate: item.plannedDate,
      plannedTime: item.plannedTime ?? '',
      status: item.status,
      note: item.note ?? ''
    });
    setIsOpen(true);
    setError(null);
  }

  function applyTaskSuggestion(taskId: string) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    setForm((current) => ({
      ...current,
      contentTaskId: task.id,
      platform: task.platform ?? current.platform,
      accountId: task.accountId ?? current.accountId
    }));
  }

  function applyAccountSuggestion(accountId: string) {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;

    setForm((current) => ({
      ...current,
      accountId: account.id,
      platform: account.platform || current.platform
    }));
  }

  async function saveItem() {
    setSaving(true);
    setError(null);

    try {
      const isEditing = Boolean(editingItemId);
      const response = await fetch(
        isEditing
          ? `${API_BASE_URL}/projects/${projectId}/calendar-items/${editingItemId}`
          : `${API_BASE_URL}/projects/${projectId}/calendar-items`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            accountId: form.accountId || undefined,
            contentTaskId: form.contentTaskId || undefined,
            platform: form.platform || undefined,
            plannedDate: form.plannedDate,
            plannedTime: form.plannedTime || undefined,
            status: form.status,
            note: form.note || undefined
          })
        }
      );

      if (!response.ok) {
        throw new Error(`保存日历项失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: CalendarItem };
      const nextItem = payload.data;

      setItems((current) => {
        if (isEditing) {
          return current.map((item) => (item.id === nextItem.id ? nextItem : item));
        }

        return [nextItem, ...current];
      });

      setIsOpen(false);
      setEditingItemId(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存日历项失败');
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(itemId: string, status: CalendarItem['status']) {
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/calendar-items/${itemId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error(`更新状态失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: CalendarItem };
      setItems((current) => current.map((item) => (item.id === payload.data.id ? payload.data : item)));
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : '更新状态失败');
    }
  }

  return (
    <section className="rounded-card border border-border bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text">内容日历</h2>
          <p className="mt-2 text-sm text-muted">把内容任务落到具体日期和发布时间，形成可执行排期。</p>
        </div>
        <button onClick={openCreateModal} className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white">
          新建日历项
        </button>
      </div>

      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

      {items.length ? (
        <div className="mt-5 grid gap-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-3xl border border-border bg-page p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-text">{item.contentTask?.title || '未关联任务'}</h3>
                    <Tag tone={toneByStatus(item.status)}>{item.status}</Tag>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {item.plannedDate}
                    {item.plannedTime ? ` ${item.plannedTime}` : ''}
                    {item.platform ? ` · ${item.platform}` : ''}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    账号：{item.account?.accountName || '未关联'} · 任务状态：{item.contentTask?.status || '未关联'}
                  </p>
                  <p className="mt-1 text-sm text-muted">{item.note || '暂无备注'}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => openEditModal(item)}
                    className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => void setStatus(item.id, 'planned')}
                    className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                  >
                    计划
                  </button>
                  <button
                    onClick={() => void setStatus(item.id, 'scheduled')}
                    className="rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                  >
                    排期
                  </button>
                  <button
                    onClick={() => void setStatus(item.id, 'published')}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
                  >
                    发布
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-3xl border border-dashed border-border bg-page p-8 text-center">
          <p className="text-sm font-semibold text-text">还没有日历项</p>
          <p className="mt-2 text-sm leading-6 text-muted">先把内容任务排进日历，后续发布就更清晰。</p>
        </div>
      )}

      {isOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-2xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-text">{editingItem ? '编辑日历项' : '新建日历项'}</h3>
                <p className="mt-2 text-sm text-muted">为 {projectName} 安排内容发布时间。</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="rounded-full border border-border px-3 py-1 text-sm">
                关闭
              </button>
            </div>

            <div className="mt-6 grid gap-4 overflow-y-auto pb-6">
              <label className="grid gap-2">
                <span className="text-sm font-semibold text-text">关联任务</span>
                <select
                  value={form.contentTaskId}
                  onChange={(event) => {
                    setForm({ ...form, contentTaskId: event.target.value });
                    applyTaskSuggestion(event.target.value);
                  }}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                >
                  <option value="">未关联</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title || '未命名任务'}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-text">关联账号</span>
                  <select
                    value={form.accountId}
                    onChange={(event) => {
                      setForm({ ...form, accountId: event.target.value });
                      applyAccountSuggestion(event.target.value);
                    }}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  >
                    <option value="">未关联</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.platform} / {account.accountName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-text">平台</span>
                  <input
                    value={form.platform}
                    onChange={(event) => setForm({ ...form, platform: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="xiaohongshu / douyin / wechat"
                  />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-text">日期</span>
                  <input
                    type="date"
                    value={form.plannedDate}
                    onChange={(event) => setForm({ ...form, plannedDate: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-text">时间</span>
                  <input
                    type="time"
                    value={form.plannedTime}
                    onChange={(event) => setForm({ ...form, plannedTime: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  />
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-text">状态</span>
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value as CalendarFormState['status'] })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                >
                  <option value="planned">planned</option>
                  <option value="scheduled">scheduled</option>
                  <option value="published">published</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-text">备注</span>
                <textarea
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                  className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="补充发布要求、备注或注意事项"
                />
              </label>
            </div>

            <div className="mt-auto flex gap-3 border-t border-border pt-4">
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
              >
                取消
              </button>
              <button
                onClick={() => void saveItem()}
                disabled={saving}
                className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? '保存中...' : '保存日历项'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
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

function toneByStatus(status: CalendarItem['status']) {
  if (status === 'published') return 'success';
  if (status === 'cancelled') return 'muted';
  return 'default';
}

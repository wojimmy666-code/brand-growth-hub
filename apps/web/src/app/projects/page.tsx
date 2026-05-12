'use client';

import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';

type ProjectItem = {
  id: string;
  name: string;
  industry?: string | null;
  description?: string | null;
  targetCustomer?: string | null;
  mainProducts?: string | null;
  brandKeywords?: string | null;
  status: 'active' | 'archived';
  accountCount: number;
  assetCount: number;
  contentTaskCount: number;
  calendarItemCount: number;
  updatedAt: string;
};

type ProjectListResponse = {
  items: ProjectItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

const emptyForm = {
  name: '',
  industry: '',
  description: '',
  targetCustomer: '',
  mainProducts: '',
  brandKeywords: '',
  status: 'active' as const
};

export default function ProjectsPage() {
  const [data, setData] = useState<ProjectListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const stats = useMemo(() => {
    if (!data) {
      return { active: 0, archived: 0, total: 0 };
    }

    return {
      active: data.items.filter((item) => item.status === 'active').length,
      archived: data.items.filter((item) => item.status === 'archived').length,
      total: data.pagination.total
    };
  }, [data]);

  const featuredProject = data?.items.length === 1 ? data.items[0] : null;

  useEffect(() => {
    loadProjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadProjects(nextKeyword = keyword) {
    setLoading(true);
    setError(null);

    try {
      const search = new URLSearchParams({
        page: '1',
        pageSize: '12'
      });

      if (nextKeyword.trim()) {
        search.set('keyword', nextKeyword.trim());
      }

      const response = await fetch(`${API_BASE_URL}/projects?${search.toString()}`, {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error(`加载项目失败：${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: ProjectListResponse };
      setData(payload.data);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : '加载项目失败');
    } finally {
      setLoading(false);
    }
  }

  async function submitProject() {
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          industry: form.industry || undefined,
          description: form.description || undefined,
          targetCustomer: form.targetCustomer || undefined,
          mainProducts: form.mainProducts || undefined,
          brandKeywords: form.brandKeywords || undefined
        })
      });

      if (!response.ok) {
        throw new Error(`创建项目失败：${response.status}`);
      }

      setForm(emptyForm);
      setIsOpen(false);
      await loadProjects();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '创建项目失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-bold text-primary">项目管理</p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-text">品牌项目列表</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-muted">
              这里是所有品牌工作的入口。项目下挂品牌画像、账号、素材、内容任务和日历。
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => loadProjects()}
              className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text transition hover:bg-page"
            >
              刷新
            </button>
            <button
              onClick={() => setIsOpen(true)}
              className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary"
            >
              新建项目
            </button>
          </div>
        </section>

        <section className="rounded-card border border-border bg-white p-6 shadow-card">
          <div className="grid gap-4 lg:grid-cols-[1.5fr_0.5fr]">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-page px-4 py-3">
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void loadProjects(keyword);
                  }
                }}
                placeholder="搜索项目名称 / 行业 / 关键词"
                className="w-full bg-transparent text-sm outline-none"
              />
              <button
                onClick={() => loadProjects(keyword)}
                className="rounded-xl bg-text px-4 py-2 text-sm font-bold text-white"
              >
                搜索
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <StatPill label="项目总数" value={stats.total} />
              <StatPill label="进行中" value={stats.active} />
              <StatPill label="已归档" value={stats.archived} />
            </div>
          </div>
        </section>

        {featuredProject ? (
          <section className="rounded-card border border-dashed border-primary/30 bg-primary/5 p-6 shadow-card">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold text-primary">示范项目快捷入口</p>
                <h2 className="mt-2 text-2xl font-extrabold text-text">{featuredProject.name}</h2>
                <p className="mt-2 text-sm text-muted">
                  当前只有一个项目，建议先从这个项目进入详情、任务和内容日历。
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/projects/${featuredProject.id}`}
                  className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
                >
                  项目详情
                </Link>
                <Link
                  href={`/projects/${featuredProject.id}/tasks`}
                  className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
                >
                  内容任务
                </Link>
                <Link
                  href={`/projects/${featuredProject.id}/calendar`}
                  className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white"
                >
                  内容日历
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            {error}
          </div>
        ) : null}

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="rounded-card border border-border bg-white p-6 shadow-card">
                <div className="h-5 w-2/3 rounded bg-page" />
                <div className="mt-4 h-4 w-1/2 rounded bg-page" />
                <div className="mt-6 h-20 rounded-3xl bg-page" />
              </div>
            ))
          ) : data?.items.length ? (
            data.items.map((project) => (
              <article key={project.id} className="rounded-card border border-border bg-white p-6 shadow-card">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-text">{project.name}</h2>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                      {project.industry ? <Tag>{project.industry}</Tag> : null}
                      <Tag tone={project.status === 'active' ? 'success' : 'muted'}>
                        {project.status === 'active' ? '进行中' : '已归档'}
                      </Tag>
                    </div>
                  </div>
                </div>

                <p className="mt-4 max-h-24 overflow-hidden text-sm leading-6 text-muted">
                  {project.description || '暂无项目简介'}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <InfoRow label="目标客户" value={project.targetCustomer || '未填写'} />
                  <InfoRow label="主推产品" value={project.mainProducts || '未填写'} />
                  <InfoRow label="品牌关键词" value={project.brandKeywords || '未填写'} />
                  <InfoRow label="更新时间" value={new Date(project.updatedAt).toLocaleDateString()} />
                </dl>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs font-semibold text-muted">
                  <CountCard label="账号" value={project.accountCount} />
                  <CountCard label="素材" value={project.assetCount} />
                  <CountCard label="内容" value={project.contentTaskCount} />
                </div>

                <div className="mt-5 flex gap-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex-1 rounded-xl bg-text px-4 py-2 text-center text-sm font-bold text-white"
                  >
                    进入项目
                  </Link>
                  <button className="rounded-xl border border-border px-4 py-2 text-sm font-bold text-text">
                    编辑
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-card border border-dashed border-border bg-white p-12 text-center shadow-card md:col-span-2 xl:col-span-3">
              <p className="text-lg font-bold text-text">还没有项目</p>
              <p className="mt-3 text-sm text-muted">先创建一个品牌项目，开始管理账号、素材和内容任务。</p>
              <button
                onClick={() => setIsOpen(true)}
                className="mt-6 rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white"
              >
                新建项目
              </button>
            </div>
          )}
        </section>

        {isOpen ? (
          <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
            <div className="flex h-full w-full max-w-xl flex-col bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-text">新建项目</h2>
                  <p className="mt-2 text-sm text-muted">填写基础信息即可创建一个品牌项目。</p>
                </div>
                <button onClick={() => setIsOpen(false)} className="rounded-full border border-border px-3 py-1 text-sm">
                  关闭
                </button>
              </div>

              <div className="mt-6 grid gap-4 overflow-y-auto pb-6">
                <Field label="项目名称 *">
                  <input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="例如：XX美妆品牌"
                  />
                </Field>
                <Field label="行业">
                  <input
                    value={form.industry}
                    onChange={(event) => setForm({ ...form, industry: event.target.value })}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="例如：美妆、教育、餐饮"
                  />
                </Field>
                <Field label="项目简介">
                  <textarea
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="一句话说明项目做什么"
                  />
                </Field>
                <Field label="目标客户">
                  <textarea
                    value={form.targetCustomer}
                    onChange={(event) => setForm({ ...form, targetCustomer: event.target.value })}
                    className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="例如：18-30岁女性用户"
                  />
                </Field>
                <Field label="主推产品">
                  <textarea
                    value={form.mainProducts}
                    onChange={(event) => setForm({ ...form, mainProducts: event.target.value })}
                    className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="例如：护肤套装、训练营"
                  />
                </Field>
                <Field label="品牌关键词">
                  <textarea
                    value={form.brandKeywords}
                    onChange={(event) => setForm({ ...form, brandKeywords: event.target.value })}
                    className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                    placeholder="例如：专业、高端、效率"
                  />
                </Field>
              </div>

              <div className="mt-auto flex gap-3 border-t border-border pt-4">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex-1 rounded-2xl border border-border px-5 py-3 text-sm font-bold text-text"
                >
                  取消
                </button>
                <button
                  onClick={() => void submitProject()}
                  disabled={submitting || !form.name.trim()}
                  className="flex-1 rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? '创建中...' : '创建项目'}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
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

function StatPill({ label, value }: { label: string; value: number }) {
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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-page px-3 py-3">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-text">{value}</dd>
    </div>
  );
}

function CountCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-page px-3 py-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-text">{value}</p>
    </div>
  );
}

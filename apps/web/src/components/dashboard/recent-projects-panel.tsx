'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type ProjectItem = {
  id: string;
  name: string;
  industry?: string | null;
  status: 'active' | 'archived';
  accountCount?: number;
  contentTaskCount?: number;
  calendarItemCount?: number;
  href: string;
  updatedAt: string;
};

type Props = {
  fallbackProject?: ProjectItem | null;
};

const STORAGE_KEY = 'bgh_recent_projects';

export function RecentProjectsPanel({ fallbackProject }: Props) {
  const [items, setItems] = useState<ProjectItem[]>(fallbackProject ? [fallbackProject] : []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as ProjectItem[]) : [];
      setItems(parsed.length ? parsed : fallbackProject ? [fallbackProject] : []);
    } catch {
      setItems(fallbackProject ? [fallbackProject] : []);
    }
  }, [fallbackProject]);

  return (
    <div className="rounded-card border border-border bg-white p-6 shadow-card">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text">最近访问项目</h2>
          <p className="mt-2 text-sm text-muted">按访问顺序展示最近打开的项目，方便继续工作。</p>
        </div>
        <span className="text-sm text-muted">{items.length ? `${items.length} 个` : '暂无记录'}</span>
      </div>

      <div className="mt-5 space-y-3">
        {items.length ? (
          items.map((item) => (
            <article key={item.id} className="rounded-3xl border border-border bg-page p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-text">{item.name}</h3>
                    <Tag tone={item.status === 'active' ? 'success' : 'muted'}>
                      {item.status === 'active' ? '进行中' : '已归档'}
                    </Tag>
                  </div>
                  <p className="mt-2 text-sm text-muted">{item.industry || '未填写行业'}</p>
                  <p className="mt-1 text-xs text-muted">最近更新：{formatDate(item.updatedAt)}</p>
                </div>
                <Link href={item.href} className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white">
                  打开
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-semibold text-muted">
                <Metric label="账号" value={item.accountCount ?? 0} />
                <Metric label="任务" value={item.contentTaskCount ?? 0} />
                <Metric label="日历" value={item.calendarItemCount ?? 0} />
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-page p-6 text-sm text-muted">
            暂无最近访问记录，先从首页的主入口进入一个项目。
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-white px-3 py-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="mt-1 text-base font-extrabold text-text">{value}</p>
    </div>
  );
}

function Tag({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'success' | 'muted' }) {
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

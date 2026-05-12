'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type ProjectBasicInfo = {
  id: string;
  name: string;
  industry?: string | null;
  description?: string | null;
  targetCustomer?: string | null;
  mainProducts?: string | null;
  brandKeywords?: string | null;
  status: 'active' | 'archived';
};

type Props = {
  project: ProjectBasicInfo;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

type ProjectFormState = {
  name: string;
  industry: string;
  description: string;
  targetCustomer: string;
  mainProducts: string;
  brandKeywords: string;
  status: 'active' | 'archived';
};

export function ProjectBasicInfoEditor({ project }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectFormState>({
    name: project.name,
    industry: project.industry ?? '',
    description: project.description ?? '',
    targetCustomer: project.targetCustomer ?? '',
    mainProducts: project.mainProducts ?? '',
    brandKeywords: project.brandKeywords ?? '',
    status: project.status
  });

  const isDirty = useMemo(() => {
    const baseline: ProjectFormState = {
      name: project.name,
      industry: project.industry ?? '',
      description: project.description ?? '',
      targetCustomer: project.targetCustomer ?? '',
      mainProducts: project.mainProducts ?? '',
      brandKeywords: project.brandKeywords ?? '',
      status: project.status
    };

    return JSON.stringify(baseline) !== JSON.stringify(form);
  }, [form, project]);

  function openEditor() {
    setForm({
      name: project.name,
      industry: project.industry ?? '',
      description: project.description ?? '',
      targetCustomer: project.targetCustomer ?? '',
      mainProducts: project.mainProducts ?? '',
      brandKeywords: project.brandKeywords ?? '',
      status: project.status
    });
    setIsOpen(true);
    setError(null);
  }

  async function saveProject() {
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${project.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: form.name,
          industry: form.industry || undefined,
          description: form.description || undefined,
          targetCustomer: form.targetCustomer || undefined,
          mainProducts: form.mainProducts || undefined,
          brandKeywords: form.brandKeywords || undefined,
          status: form.status
        })
      });

      if (!response.ok) {
        throw new Error(`保存项目失败：${response.status}`);
      }

      setIsOpen(false);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存项目失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        onClick={openEditor}
        className="rounded-2xl border border-border bg-white px-5 py-3 text-sm font-bold text-text"
      >
        编辑项目
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-text">编辑项目</h2>
                <p className="mt-2 text-sm text-muted">修改项目基础信息后，详情页和项目列表会同步更新。</p>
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
                  placeholder="例如：Demo 品牌项目"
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
                  placeholder="用一句话说明项目做什么"
                />
              </Field>
              <Field label="目标客户">
                <textarea
                  value={form.targetCustomer}
                  onChange={(event) => setForm({ ...form, targetCustomer: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：18-30 岁女性用户"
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
              <Field label="状态">
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value === 'archived' ? 'archived' : 'active' })
                  }
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                >
                  <option value="active">进行中</option>
                  <option value="archived">已归档</option>
                </select>
              </Field>
            </div>

            {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted">{isDirty ? '有未保存修改' : '已与当前项目同步'}</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-2xl border border-border px-5 py-3 text-sm font-bold text-text"
                >
                  取消
                </button>
                <button
                  onClick={() => void saveProject()}
                  disabled={saving || !form.name.trim()}
                  className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? '保存中...' : '保存修改'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-text">{label}</span>
      {children}
    </label>
  );
}

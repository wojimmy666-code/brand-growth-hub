'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type BrandProfile = {
  id: string;
  brandName?: string | null;
  brandStory?: string | null;
  coreSellingPoints?: string | null;
  targetAudience?: string | null;
  priceRange?: string | null;
  conversionPath?: string | null;
  commonQuestions?: string | null;
  competitorInfo?: string | null;
  contentConstraints?: string | null;
  toneStyle?: string | null;
  visualStyle?: string | null;
};

type Props = {
  projectId: string;
  projectName: string;
  brandProfile: BrandProfile | null;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

type BrandFormState = {
  brandName: string;
  brandStory: string;
  coreSellingPoints: string;
  targetAudience: string;
  priceRange: string;
  conversionPath: string;
  commonQuestions: string;
  competitorInfo: string;
  contentConstraints: string;
  toneStyle: string;
  visualStyle: string;
};

const emptyForm: BrandFormState = {
  brandName: '',
  brandStory: '',
  coreSellingPoints: '',
  targetAudience: '',
  priceRange: '',
  conversionPath: '',
  commonQuestions: '',
  competitorInfo: '',
  contentConstraints: '',
  toneStyle: '',
  visualStyle: ''
};

export function BrandProfileEditor({ projectId, projectName, brandProfile }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState<BrandFormState>({
    ...emptyForm,
    brandName: brandProfile?.brandName ?? projectName,
    brandStory: brandProfile?.brandStory ?? '',
    coreSellingPoints: brandProfile?.coreSellingPoints ?? '',
    targetAudience: brandProfile?.targetAudience ?? '',
    priceRange: brandProfile?.priceRange ?? '',
    conversionPath: brandProfile?.conversionPath ?? '',
    commonQuestions: brandProfile?.commonQuestions ?? '',
    competitorInfo: brandProfile?.competitorInfo ?? '',
    contentConstraints: brandProfile?.contentConstraints ?? '',
    toneStyle: brandProfile?.toneStyle ?? '',
    visualStyle: brandProfile?.visualStyle ?? ''
  });

  const isDirty = useMemo(() => {
    const baseline: BrandFormState = {
      ...emptyForm,
      brandName: brandProfile?.brandName ?? projectName,
      brandStory: brandProfile?.brandStory ?? '',
      coreSellingPoints: brandProfile?.coreSellingPoints ?? '',
      targetAudience: brandProfile?.targetAudience ?? '',
      priceRange: brandProfile?.priceRange ?? '',
      conversionPath: brandProfile?.conversionPath ?? '',
      commonQuestions: brandProfile?.commonQuestions ?? '',
      competitorInfo: brandProfile?.competitorInfo ?? '',
      contentConstraints: brandProfile?.contentConstraints ?? '',
      toneStyle: brandProfile?.toneStyle ?? '',
      visualStyle: brandProfile?.visualStyle ?? ''
    };

    return JSON.stringify(baseline) !== JSON.stringify(form);
  }, [brandProfile, form, projectName]);

  async function saveBrandProfile() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/brand-profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          brandName: form.brandName || undefined,
          brandStory: form.brandStory || undefined,
          coreSellingPoints: form.coreSellingPoints || undefined,
          targetAudience: form.targetAudience || undefined,
          priceRange: form.priceRange || undefined,
          conversionPath: form.conversionPath || undefined,
          commonQuestions: form.commonQuestions || undefined,
          competitorInfo: form.competitorInfo || undefined,
          contentConstraints: form.contentConstraints || undefined,
          toneStyle: form.toneStyle || undefined,
          visualStyle: form.visualStyle || undefined
        })
      });

      if (!response.ok) {
        throw new Error(`保存品牌画像失败：${response.status}`);
      }

      setMessage('品牌画像已保存');
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存品牌画像失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-card border border-border bg-white p-6 shadow-card">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-lg font-bold text-text">品牌画像</h2>
          <p className="mt-2 text-sm text-muted">这里维护 AI 生成内容时要使用的品牌上下文。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {brandProfile ? '已创建' : '待创建'}
          </span>
          {brandProfile?.id ? (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">ID {brandProfile.id}</span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-5">
        <ProfileSection title="品牌定位" description="先把品牌是谁、说什么、像什么讲清楚。">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="品牌名">
              <input
                value={form.brandName}
                onChange={(event) => setForm({ ...form, brandName: event.target.value })}
                className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：Demo Beauty"
              />
            </Field>
            <Field label="语气风格">
              <input
                value={form.toneStyle}
                onChange={(event) => setForm({ ...form, toneStyle: event.target.value })}
                className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：专业、克制、可信赖"
              />
            </Field>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="品牌故事">
              <textarea
                value={form.brandStory}
                onChange={(event) => setForm({ ...form, brandStory: event.target.value })}
                className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="品牌起源、使命和核心价值"
              />
            </Field>
            <Field label="视觉风格">
              <textarea
                value={form.visualStyle}
                onChange={(event) => setForm({ ...form, visualStyle: event.target.value })}
                className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：明亮、轻奢、干净"
              />
            </Field>
          </div>
          <Field label="核心卖点">
            <textarea
              value={form.coreSellingPoints}
              onChange={(event) => setForm({ ...form, coreSellingPoints: event.target.value })}
              className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="成分、效果、体验、服务等"
            />
          </Field>
        </ProfileSection>

        <ProfileSection title="受众与转化" description="描述谁会买、为什么买、怎么转化。">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="目标受众">
              <textarea
                value={form.targetAudience}
                onChange={(event) => setForm({ ...form, targetAudience: event.target.value })}
                className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="谁会买，为什么买"
              />
            </Field>
            <Field label="价格带">
              <input
                value={form.priceRange}
                onChange={(event) => setForm({ ...form, priceRange: event.target.value })}
                className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：中高端"
              />
            </Field>
          </div>
          <Field label="转化路径">
            <textarea
              value={form.conversionPath}
              onChange={(event) => setForm({ ...form, conversionPath: event.target.value })}
              className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="内容种草 -> 私信咨询 -> 店铺成交"
            />
          </Field>
          <Field label="常见问题">
            <textarea
              value={form.commonQuestions}
              onChange={(event) => setForm({ ...form, commonQuestions: event.target.value })}
              className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
              placeholder="用户最常问什么"
            />
          </Field>
        </ProfileSection>

        <ProfileSection title="约束与竞品" description="告诉 AI 不能说什么，以及怎么和竞品区分。">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="竞品信息">
              <textarea
                value={form.competitorInfo}
                onChange={(event) => setForm({ ...form, competitorInfo: event.target.value })}
                className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="主要竞品和差异点"
              />
            </Field>
            <Field label="内容约束">
              <textarea
                value={form.contentConstraints}
                onChange={(event) => setForm({ ...form, contentConstraints: event.target.value })}
                className="min-h-28 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                placeholder="不能说什么，不能写什么"
              />
            </Field>
          </div>
        </ProfileSection>
      </div>

      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}
      {message ? <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{message}</p> : null}

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted">{isDirty ? '有未保存修改' : '已与当前详情同步'}</p>
        <button
          onClick={() => void saveBrandProfile()}
          disabled={saving}
          className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? '保存中...' : '保存品牌画像'}
        </button>
      </div>
    </div>
  );
}

function ProfileSection({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-border bg-page p-5">
      <div className="mb-4">
        <h3 className="text-base font-bold text-text">{title}</h3>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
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

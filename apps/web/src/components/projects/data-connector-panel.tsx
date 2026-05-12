'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type DataAcquisitionJob = {
  id: string;
  platform: string;
  targetType: string;
  sourceType: string;
  sourceMethod?: string | null;
  targetUrl?: string | null;
  status: string;
  resultSummary?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  completedAt?: string | null;
};

type DataEvidence = {
  id: string;
  evidenceType: string;
  sourceType: string;
  sourceMethod?: string | null;
  confidence: string;
  confirmedByUser: boolean;
  title?: string | null;
  url?: string | null;
  fileUrl?: string | null;
  rawText?: string | null;
  capturedAt: string;
};

type CompetitorObservation = {
  id: string;
  competitorId: string;
  positioning?: string | null;
  contentStyle?: string | null;
  coverStyle?: string | null;
  conversionPath?: string | null;
  confidence: string;
  confirmedByUser: boolean;
  createdAt: string;
};

type CompetitorOption = {
  id: string;
  accountName: string;
  platform: string;
};

type Props = {
  projectId: string;
  accountId: string;
  platform: string;
  competitors: CompetitorOption[];
  acquisitionJobs: DataAcquisitionJob[];
  evidence: DataEvidence[];
  observations: CompetitorObservation[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

export function DataConnectorPanel({
  projectId,
  accountId,
  platform,
  competitors,
  acquisitionJobs,
  evidence,
  observations
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [jobForm, setJobForm] = useState({
    targetType: 'competitor_profile',
    sourceType: 'browser_observation',
    targetUrl: '',
    sourceMethod: 'browser_agent',
    requestedBy: ''
  });
  const [evidenceForm, setEvidenceForm] = useState({
    evidenceType: 'browser_summary',
    sourceType: 'manual_input',
    sourceMethod: 'manual_form',
    confidence: 'medium',
    title: '',
    url: '',
    fileUrl: '',
    rawText: '',
    confirmedByUser: true
  });
  const [observationForm, setObservationForm] = useState({
    competitorId: competitors[0]?.id ?? '',
    positioning: '',
    contentStyle: '',
    coverStyle: '',
    conversionPath: '',
    confidence: 'medium',
    confirmedByUser: false
  });

  async function postJson<T>(url: string, body: unknown): Promise<T> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.error?.message || payload?.message || `请求失败：${response.status}`);
    }

    return (payload?.data ?? payload) as T;
  }

  async function createJob() {
    setLoading('job');
    setMessage(null);

    try {
      await postJson(`${API_BASE_URL}/projects/${projectId}/data-acquisition-jobs`, {
        accountId,
        platform,
        targetType: jobForm.targetType,
        sourceType: jobForm.sourceType,
        sourceMethod: jobForm.sourceMethod || undefined,
        targetUrl: jobForm.targetUrl || undefined,
        requestedBy: jobForm.requestedBy || undefined,
        requestPayload: {
          createdFrom: 'web_panel'
        }
      });
      setMessage('数据采集任务已创建');
      setJobForm({
        targetType: 'competitor_profile',
        sourceType: 'browser_observation',
        targetUrl: '',
        sourceMethod: 'browser_agent',
        requestedBy: ''
      });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '创建任务失败');
    } finally {
      setLoading(null);
    }
  }

  async function createEvidence() {
    setLoading('evidence');
    setMessage(null);

    try {
      await postJson(`${API_BASE_URL}/projects/${projectId}/data-evidence`, {
        accountId,
        evidenceType: evidenceForm.evidenceType,
        sourceType: evidenceForm.sourceType,
        sourceMethod: evidenceForm.sourceMethod || undefined,
        confidence: evidenceForm.confidence,
        title: evidenceForm.title || undefined,
        url: evidenceForm.url || undefined,
        fileUrl: evidenceForm.fileUrl || undefined,
        rawText: evidenceForm.rawText || undefined,
        rawJson: evidenceForm.rawText ? { text: evidenceForm.rawText } : undefined,
        confirmedByUser: evidenceForm.confirmedByUser
      });
      setMessage('证据已保存');
      setEvidenceForm({
        evidenceType: 'browser_summary',
        sourceType: 'manual_input',
        sourceMethod: 'manual_form',
        confidence: 'medium',
        title: '',
        url: '',
        fileUrl: '',
        rawText: '',
        confirmedByUser: true
      });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存证据失败');
    } finally {
      setLoading(null);
    }
  }

  async function createObservation() {
    setLoading('observation');
    setMessage(null);

    try {
      if (!observationForm.competitorId) {
        throw new Error('请选择一个对标账号');
      }

      await postJson(`${API_BASE_URL}/projects/${projectId}/competitor-observations`, {
        competitorId: observationForm.competitorId,
        positioning: observationForm.positioning || undefined,
        contentStyle: observationForm.contentStyle || undefined,
        coverStyle: observationForm.coverStyle || undefined,
        conversionPath: observationForm.conversionPath || undefined,
        sourceType: 'browser_observation',
        sourceMethod: 'manual_observation',
        confidence: observationForm.confidence,
        confirmedByUser: observationForm.confirmedByUser,
        topicPatterns: observationForm.contentStyle ? [observationForm.contentStyle] : undefined,
        titlePatterns: observationForm.coverStyle ? [observationForm.coverStyle] : undefined,
        strengths: observationForm.positioning ? [observationForm.positioning] : undefined,
        weaknesses: undefined,
        evidenceIds: undefined
      });
      setMessage('对标观察已保存');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '保存对标观察失败');
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-white p-6 shadow-card">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">数据接入层</p>
          <h2 className="mt-2 text-lg font-bold text-text">任务、证据、对标观察</h2>
          <p className="mt-2 text-sm text-muted">这里不直接抓平台数据，只负责把可追溯的数据接入到系统里。</p>
        </div>
        {message ? <p className="rounded-lg bg-page px-4 py-2 text-sm text-text">{message}</p> : null}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="1. 创建采集任务">
          <div className="grid gap-4">
            <Field label="目标类型">
              <select
                value={jobForm.targetType}
                onChange={(event) => setJobForm({ ...jobForm, targetType: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              >
                <option value="own_account_profile">自有账号资料</option>
                <option value="own_account_contents">自有账号内容</option>
                <option value="competitor_profile">对标账号资料</option>
                <option value="competitor_contents">对标账号内容</option>
                <option value="platform_trend">平台趋势</option>
                <option value="third_party_report">第三方报告</option>
              </select>
            </Field>
            <Field label="接入方式">
              <select
                value={jobForm.sourceType}
                onChange={(event) => setJobForm({ ...jobForm, sourceType: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              >
                <option value="manual_input">手工录入</option>
                <option value="browser_observation">浏览器观察</option>
                <option value="official_api">官方 API</option>
                <option value="platform_export">平台导出</option>
                <option value="screenshot_analysis">截图识别</option>
                <option value="third_party_import">第三方导入</option>
                <option value="internal_history">内部历史</option>
                <option value="url_resolution">链接解析</option>
              </select>
            </Field>
            <Field label="目标链接">
              <input
                value={jobForm.targetUrl}
                onChange={(event) => setJobForm({ ...jobForm, targetUrl: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="可选：账号主页、内容页或报告链接"
              />
            </Field>
            <Field label="sourceMethod">
              <input
                value={jobForm.sourceMethod}
                onChange={(event) => setJobForm({ ...jobForm, sourceMethod: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如 browser_agent / manual_form"
              />
            </Field>
            <button
              onClick={() => void createJob()}
              disabled={loading === 'job'}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'job' ? '创建中...' : '创建任务'}
            </button>
          </div>
        </Card>

        <Card title="2. 记录证据">
          <div className="grid gap-4">
            <Field label="证据类型">
              <select
                value={evidenceForm.evidenceType}
                onChange={(event) => setEvidenceForm({ ...evidenceForm, evidenceType: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              >
                <option value="screenshot">截图</option>
                <option value="html_extract">页面提取</option>
                <option value="manual_note">人工记录</option>
                <option value="csv_import">CSV 导入</option>
                <option value="api_response">API 响应</option>
                <option value="browser_summary">浏览器摘要</option>
              </select>
            </Field>
            <Field label="标题">
              <input
                value={evidenceForm.title}
                onChange={(event) => setEvidenceForm({ ...evidenceForm, title: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <Field label="链接">
              <input
                value={evidenceForm.url}
                onChange={(event) => setEvidenceForm({ ...evidenceForm, url: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <Field label="证据内容">
              <textarea
                value={evidenceForm.rawText}
                onChange={(event) => setEvidenceForm({ ...evidenceForm, rawText: event.target.value })}
                className="min-h-24 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <button
              onClick={() => void createEvidence()}
              disabled={loading === 'evidence'}
              className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'evidence' ? '保存中...' : '保存证据'}
            </button>
          </div>
        </Card>

        <Card title="3. 对标观察">
          <div className="grid gap-4">
            <Field label="对标账号">
              <select
                value={observationForm.competitorId}
                onChange={(event) => setObservationForm({ ...observationForm, competitorId: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              >
                <option value="">请选择</option>
                {competitors.map((competitor) => (
                  <option key={competitor.id} value={competitor.id}>
                    {competitor.accountName} / {competitor.platform}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="定位观察">
              <textarea
                value={observationForm.positioning}
                onChange={(event) => setObservationForm({ ...observationForm, positioning: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <Field label="内容风格">
              <textarea
                value={observationForm.contentStyle}
                onChange={(event) => setObservationForm({ ...observationForm, contentStyle: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <Field label="转化路径">
              <textarea
                value={observationForm.conversionPath}
                onChange={(event) => setObservationForm({ ...observationForm, conversionPath: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <button
              onClick={() => void createObservation()}
              disabled={loading === 'observation'}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'observation' ? '保存中...' : '保存观察'}
            </button>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <ListCard
          title="采集任务"
          emptyText="暂无任务"
          items={acquisitionJobs.map((job) => ({
            key: job.id,
            title: `${job.targetType} / ${job.status}`,
            meta: `${job.platform} · ${job.sourceType}${job.sourceMethod ? ` · ${job.sourceMethod}` : ''}`,
            detail: job.targetUrl || job.resultSummary || job.errorMessage || job.createdAt
          }))}
        />
        <ListCard
          title="证据"
          emptyText="暂无证据"
          items={evidence.map((item) => ({
            key: item.id,
            title: `${item.evidenceType} / ${item.confidence}`,
            meta: `${item.sourceType}${item.sourceMethod ? ` · ${item.sourceMethod}` : ''}${item.confirmedByUser ? ' · 已确认' : ''}`,
            detail: item.title || item.rawText || item.url || item.capturedAt
          }))}
        />
        <ListCard
          title="对标观察"
          emptyText="暂无观察"
          items={observations.map((item) => ({
            key: item.id,
            title: `${item.competitorId} / ${item.confidence}`,
            meta: item.confirmedByUser ? '已确认' : '未确认',
            detail: [item.positioning, item.contentStyle, item.coverStyle, item.conversionPath].filter(Boolean).join(' · ')
          }))}
        />
      </div>
    </section>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-page p-5">
      <h3 className="text-base font-bold text-text">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ListCard({
  title,
  emptyText,
  items
}: {
  title: string;
  emptyText: string;
  items: Array<{ key: string; title: string; meta: string; detail: string }>;
}) {
  return (
    <section className="rounded-lg border border-border bg-page p-5">
      <h3 className="text-base font-bold text-text">{title}</h3>
      <div className="mt-4 space-y-3">
        {items.length ? (
          items.map((item) => (
            <div key={item.key} className="rounded-lg border border-border bg-white px-4 py-3">
              <p className="font-semibold text-text">{item.title}</p>
              <p className="mt-1 text-xs text-muted">{item.meta}</p>
              <p className="mt-2 text-sm text-muted">{item.detail || '无详情'}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">{emptyText}</p>
        )}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-text">
      <span>{label}</span>
      {children}
    </label>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountProfile = {
  accountName: string;
  homepageUrl?: string | null;
  handle?: string | null;
  platform: string;
  avatarUrl?: string | null;
  bio?: string | null;
  positioning?: string | null;
  targetAudience?: string | null;
  contentStyle?: string | null;
  conversionGoal?: string | null;
  followerCount: number;
  followingCount: number;
  contentCount: number;
  verified?: boolean;
  status: string;
};

type Snapshot = {
  id: string;
  capturedAt: string;
  followerCount: number;
  followingCount?: number;
  contentCount: number;
  status: string;
};

type Competitor = {
  id: string;
  accountName: string;
  platform: string;
  confirmStatus: string;
  relationType?: string;
};

type Props = {
  projectId: string;
  accountId: string;
  account: AccountProfile;
  snapshots: Snapshot[];
  competitors: Competitor[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

export function AccountIntelligenceWorkbench({ projectId, accountId, account, snapshots, competitors }: Props) {
  const router = useRouter();
  const [resolveUrl, setResolveUrl] = useState(account.homepageUrl ?? '');
  const [resolveName, setResolveName] = useState(account.accountName.includes('待补充') ? '' : account.accountName);
  const [createResolvedAccount, setCreateResolvedAccount] = useState(true);
  const [syncForm, setSyncForm] = useState({
    accountName: account.accountName.includes('待补充') ? '' : account.accountName,
    handle: account.handle ?? '',
    profileUrl: account.homepageUrl ?? '',
    avatarUrl: account.avatarUrl ?? '',
    bio: account.bio ?? '',
    positioning: account.positioning ?? '',
    targetAudience: account.targetAudience ?? '',
    contentStyle: account.contentStyle ?? '',
    conversionGoal: account.conversionGoal ?? '',
    followerCount: account.followerCount,
    followingCount: account.followingCount,
    contentCount: account.contentCount,
    verified: Boolean(account.verified),
    dataSource: 'manual'
  });
  const [competitorForm, setCompetitorForm] = useState({
    url: '',
    accountName: '',
    platform: account.platform,
    reason: '',
    confirmStatus: 'confirmed'
  });
  const [analysisForm, setAnalysisForm] = useState({
    competitorIds: competitors.map((item) => item.id).join(','),
    snapshotId: snapshots[0]?.id ?? '',
    analysisScope: '账号定位、内容结构、主页转化、对标差距',
    extraInstructions: '请输出清晰的问题诊断、对标差距和下一步运营建议。'
  });
  const [planForm, setPlanForm] = useState({
    periodDays: 30,
    title: '',
    objective: '提升账号内容质量、主页转化和稳定增长能力',
    extraInstructions: '请按周拆解任务，并给出可执行动作。'
  });
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const competitorHint = useMemo(
    () => (competitors.length ? `当前已有 ${competitors.length} 个对标账号` : '当前还没有对标账号，建议先补充 3 个同平台同品类账号'),
    [competitors.length]
  );

  async function postJson<T>(url: string, body?: unknown): Promise<T> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.message || `请求失败：${response.status}`);
    }

    return (payload?.data ?? payload) as T;
  }

  async function runResolve() {
    setLoading('resolve');
    setMessage(null);

    try {
      const result = await postJson<{
        resolved: { platform: string; handle: string | null; profileUrl: string; accountName: string };
        account: { id: string } | null;
      }>(`${API_BASE_URL}/projects/${projectId}/account-intelligence/resolve`, {
        url: resolveUrl,
        accountName: resolveName || undefined,
        createAccount: createResolvedAccount
      });

      setMessage(`已识别为 ${result.resolved.platform}，账号名称：${result.resolved.accountName}`);
      if (result.account?.id) {
        router.push(`/projects/${projectId}/accounts/${result.account.id}/intelligence`);
      } else {
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '解析失败');
    } finally {
      setLoading(null);
    }
  }

  async function runSync() {
    setLoading('sync');
    setMessage(null);

    try {
      if (!syncForm.accountName.trim()) {
        throw new Error('请先填写真实账号名称。');
      }

      await postJson(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence/sync`, {
        ...syncForm,
        followerCount: Number(syncForm.followerCount || 0),
        followingCount: Number(syncForm.followingCount || 0),
        contentCount: Number(syncForm.contentCount || 0),
        verified: Boolean(syncForm.verified),
        rawData: {
          source: 'manual',
          syncedAt: new Date().toISOString()
        },
        status: 'manual'
      });

      setMessage('账号资料和快照已同步。');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '同步失败');
    } finally {
      setLoading(null);
    }
  }

  async function createCompetitor() {
    setLoading('competitor');
    setMessage(null);

    try {
      if (!competitorForm.url.trim() && !competitorForm.accountName.trim()) {
        throw new Error('请至少填写对标账号链接或账号名称。');
      }

      await postJson(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence/competitors`, {
        url: competitorForm.url || undefined,
        accountName: competitorForm.accountName || undefined,
        platform: competitorForm.platform || account.platform,
        reason: competitorForm.reason || undefined,
        confirmStatus: competitorForm.confirmStatus
      });

      setMessage('对标账号已添加。');
      setCompetitorForm({
        url: '',
        accountName: '',
        platform: account.platform,
        reason: '',
        confirmStatus: 'confirmed'
      });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '添加对标账号失败');
    } finally {
      setLoading(null);
    }
  }

  async function runAnalyze() {
    setLoading('analyze');
    setMessage(null);

    try {
      await postJson(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence/analyze`, {
        competitorIds: analysisForm.competitorIds || undefined,
        snapshotId: analysisForm.snapshotId || undefined,
        analysisScope: analysisForm.analysisScope || undefined,
        extraInstructions: analysisForm.extraInstructions || undefined
      });

      setMessage('分析已完成。');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '分析失败');
    } finally {
      setLoading(null);
    }
  }

  async function runPlan() {
    setLoading('plan');
    setMessage(null);

    try {
      await postJson(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence/operation-plan`, {
        periodDays: Number(planForm.periodDays),
        title: planForm.title || undefined,
        objective: planForm.objective || undefined,
        extraInstructions: planForm.extraInstructions || undefined
      });

      setMessage('运营方案已生成。');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '生成方案失败');
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="rounded-lg border border-border bg-white p-6 shadow-card">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">账号智能工作台</p>
          <h2 className="mt-2 text-lg font-bold text-text">解析、补资料、加对标、生成诊断</h2>
          <p className="mt-2 text-sm text-muted">{competitorHint}</p>
        </div>
        {message ? <p className="rounded-lg bg-page px-4 py-2 text-sm text-text">{message}</p> : null}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="1. 解析账号链接">
          <div className="grid gap-4">
            <Field label="账号地址">
              <input
                value={resolveUrl}
                onChange={(event) => setResolveUrl(event.target.value)}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="粘贴小红书、抖音、TikTok、Instagram、X 等账号主页链接"
              />
            </Field>
            <Field label="账号名称">
              <input
                value={resolveName}
                onChange={(event) => setResolveName(event.target.value)}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="短链无法识别真实昵称时，请在这里填写"
              />
            </Field>
            <label className="flex items-center gap-3 text-sm text-text">
              <input
                type="checkbox"
                checked={createResolvedAccount}
                onChange={(event) => setCreateResolvedAccount(event.target.checked)}
              />
              解析后创建或更新账号
            </label>
            <button
              onClick={() => void runResolve()}
              disabled={loading === 'resolve'}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'resolve' ? '解析中...' : '解析账号'}
            </button>
          </div>
        </Panel>

        <Panel title="2. 补齐账号资料">
          <div className="grid gap-4">
            <Field label="真实账号名称">
              <input
                value={syncForm.accountName}
                onChange={(event) => setSyncForm({ ...syncForm, accountName: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：某某品牌官方号"
              />
            </Field>
            <Field label="主页链接">
              <input
                value={syncForm.profileUrl}
                onChange={(event) => setSyncForm({ ...syncForm, profileUrl: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="粉丝数">
                <input
                  type="number"
                  min={0}
                  value={syncForm.followerCount}
                  onChange={(event) => setSyncForm({ ...syncForm, followerCount: Number(event.target.value || 0) })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
              <Field label="关注数">
                <input
                  type="number"
                  min={0}
                  value={syncForm.followingCount}
                  onChange={(event) => setSyncForm({ ...syncForm, followingCount: Number(event.target.value || 0) })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
              <Field label="内容数">
                <input
                  type="number"
                  min={0}
                  value={syncForm.contentCount}
                  onChange={(event) => setSyncForm({ ...syncForm, contentCount: Number(event.target.value || 0) })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Handle">
                <input
                  value={syncForm.handle}
                  onChange={(event) => setSyncForm({ ...syncForm, handle: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
              <Field label="头像链接">
                <input
                  value={syncForm.avatarUrl}
                  onChange={(event) => setSyncForm({ ...syncForm, avatarUrl: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
            </div>
            <Field label="账号简介">
              <textarea
                value={syncForm.bio}
                onChange={(event) => setSyncForm({ ...syncForm, bio: event.target.value })}
                className="min-h-24 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="填写主页简介、账号定位、核心卖点或联系方式"
              />
            </Field>
            <Field label="账号定位">
              <textarea
                value={syncForm.positioning}
                onChange={(event) => setSyncForm({ ...syncForm, positioning: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：品牌官方种草账号、创始人 IP、专家科普账号"
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="目标受众">
                <textarea
                  value={syncForm.targetAudience}
                  onChange={(event) => setSyncForm({ ...syncForm, targetAudience: event.target.value })}
                  className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：18-30 岁女性用户"
                />
              </Field>
              <Field label="内容风格">
                <textarea
                  value={syncForm.contentStyle}
                  onChange={(event) => setSyncForm({ ...syncForm, contentStyle: event.target.value })}
                  className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                  placeholder="例如：图文种草、测评、教程、口播"
                />
              </Field>
            </div>
            <Field label="转化目标">
              <textarea
                value={syncForm.conversionGoal}
                onChange={(event) => setSyncForm({ ...syncForm, conversionGoal: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：私信咨询、店铺访问、加购、表单留资"
              />
            </Field>
            <button
              onClick={() => void runSync()}
              disabled={loading === 'sync'}
              className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'sync' ? '同步中...' : '保存并生成快照'}
            </button>
          </div>
        </Panel>

        <Panel title="3. 添加对标账号">
          <div className="grid gap-4">
            <Field label="对标账号链接">
              <input
                value={competitorForm.url}
                onChange={(event) => setCompetitorForm({ ...competitorForm, url: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="粘贴同类产品或竞品账号主页链接"
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="账号名称">
                <input
                  value={competitorForm.accountName}
                  onChange={(event) => setCompetitorForm({ ...competitorForm, accountName: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                  placeholder="短链无法识别时手动填写"
                />
              </Field>
              <Field label="平台">
                <input
                  value={competitorForm.platform}
                  onChange={(event) => setCompetitorForm({ ...competitorForm, platform: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
            </div>
            <Field label="为什么作为对标">
              <textarea
                value={competitorForm.reason}
                onChange={(event) => setCompetitorForm({ ...competitorForm, reason: event.target.value })}
                className="min-h-20 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="例如：同品类、同客群、内容表现好、转化路径清晰"
              />
            </Field>
            <button
              onClick={() => void createCompetitor()}
              disabled={loading === 'competitor'}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'competitor' ? '添加中...' : '添加对标账号'}
            </button>
          </div>
        </Panel>

        <Panel title="4. 生成账号分析">
          <div className="grid gap-4">
            <Field label="对标账号 ID">
              <input
                value={analysisForm.competitorIds}
                onChange={(event) => setAnalysisForm({ ...analysisForm, competitorIds: event.target.value })}
                className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                placeholder="为空时默认使用最近 5 个对标账号"
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="快照 ID">
                <input
                  value={analysisForm.snapshotId}
                  onChange={(event) => setAnalysisForm({ ...analysisForm, snapshotId: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                  placeholder="为空时默认使用最新快照"
                />
              </Field>
              <Field label="分析范围">
                <input
                  value={analysisForm.analysisScope}
                  onChange={(event) => setAnalysisForm({ ...analysisForm, analysisScope: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
            </div>
            <Field label="额外要求">
              <textarea
                value={analysisForm.extraInstructions}
                onChange={(event) => setAnalysisForm({ ...analysisForm, extraInstructions: event.target.value })}
                className="min-h-24 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <button
              onClick={() => void runAnalyze()}
              disabled={loading === 'analyze'}
              className="rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'analyze' ? '分析中...' : '开始分析'}
            </button>
          </div>
        </Panel>

        <Panel title="5. 生成运营方案">
          <div className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="周期天数">
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={planForm.periodDays}
                  onChange={(event) => setPlanForm({ ...planForm, periodDays: Number(event.target.value || 30) })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
              <Field label="方案标题">
                <input
                  value={planForm.title}
                  onChange={(event) => setPlanForm({ ...planForm, title: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                  placeholder="可选"
                />
              </Field>
              <Field label="运营目标">
                <input
                  value={planForm.objective}
                  onChange={(event) => setPlanForm({ ...planForm, objective: event.target.value })}
                  className="w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
            </div>
            <Field label="额外要求">
              <textarea
                value={planForm.extraInstructions}
                onChange={(event) => setPlanForm({ ...planForm, extraInstructions: event.target.value })}
                className="min-h-24 w-full rounded-lg border border-border px-4 py-3 text-sm outline-none"
              />
            </Field>
            <button
              onClick={() => void runPlan()}
              disabled={loading === 'plan'}
              className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === 'plan' ? '生成中...' : '生成运营方案'}
            </button>
          </div>
        </Panel>
      </div>
    </section>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-page p-5">
      <h3 className="text-base font-bold text-text">{title}</h3>
      <div className="mt-4">{children}</div>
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

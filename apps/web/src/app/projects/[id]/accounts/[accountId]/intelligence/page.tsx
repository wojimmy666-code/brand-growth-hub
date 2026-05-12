import { notFound } from 'next/navigation';
import { AccountIntelligenceWorkbench } from '@/components/projects/account-intelligence-workbench';

type PageProps = {
  params: Promise<{
    id: string;
    accountId: string;
  }>;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

type AnalysisResult = {
  profileDiagnosis?: {
    positioning?: string;
    audience?: string;
    conversion?: string;
  };
  contentDiagnosis?: {
    contentPillars?: string[];
    strengths?: string[];
    weaknesses?: string[];
  };
  competitorBenchmark?: {
    findings?: string[];
    patterns?: string[];
  };
  gapAnalysis?: {
    criticalGaps?: string[];
    quickWins?: string[];
  };
  operationPlan?: {
    strategy?: string;
    cadence?: string;
    contentDirections?: string[];
    metrics?: string[];
  };
};

type IntelligenceDashboard = {
  project: {
    id: string;
    name: string;
    industry?: string | null;
  };
  account: {
    id: string;
    platform: string;
    accountName: string;
    handle?: string | null;
    homepageUrl?: string | null;
    avatarUrl?: string | null;
    bio?: string | null;
    verified?: boolean;
    followerCount: number;
    followingCount: number;
    contentCount: number;
    status: string;
    positioning?: string | null;
    targetAudience?: string | null;
    contentStyle?: string | null;
    conversionGoal?: string | null;
  };
  snapshots: Array<{
    id: string;
    capturedAt: string;
    followerCount: number;
    followingCount?: number;
    contentCount: number;
    status: string;
    bio?: string | null;
  }>;
  competitors: Array<{
    id: string;
    accountName: string;
    platform: string;
    confirmStatus: string;
    relationType: string;
    reason?: string | null;
  }>;
  analysisRuns: Array<{
    id: string;
    summary?: string | null;
    status: string;
    result?: AnalysisResult | null;
    createdAt: string;
  }>;
  operationPlans: Array<{
    id: string;
    title: string;
    objective?: string | null;
    status: string;
    createdAt: string;
    items: Array<{
      id: string;
      title: string;
      status: string;
    }>;
  }>;
  latestAnalysisRun?: {
    id: string;
    summary?: string | null;
    status: string;
    result?: AnalysisResult | null;
  } | null;
  latestOperationPlan?: {
    id: string;
    title: string;
    status: string;
    items: Array<{
      id: string;
      title: string;
      status: string;
    }>;
  } | null;
  capabilities: {
    platform: string;
    resolveUrl: boolean;
    fetchProfile: boolean;
    fetchRecentContents: boolean;
    fetchInsights: boolean;
    searchCompetitors: boolean;
    requiresOAuth: boolean;
    requiresBusinessAccount: boolean;
    supportsManualFallback: boolean;
  };
};

async function loadDashboard(projectId: string, accountId: string) {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence`, {
    cache: 'no-store'
  });

  if (!response.ok) {
    if (response.status === 404) {
      notFound();
    }

    throw new Error(`加载账号智能面板失败：${response.status}`);
  }

  const payload = (await response.json()) as { success: boolean; data: IntelligenceDashboard };
  return payload.data;
}

export default async function AccountIntelligencePage({ params }: PageProps) {
  const resolved = await params;
  const dashboard = await loadDashboard(resolved.id, resolved.accountId);
  const latestResult = dashboard.latestAnalysisRun?.result ?? null;

  return (
    <main className="min-h-screen bg-page px-6 py-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="border-b border-border bg-page pb-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">账号智能分析</p>
              <h1 className="mt-2 text-3xl font-bold text-text">{dashboard.account.accountName}</h1>
              <p className="mt-3 text-sm text-muted">
                {dashboard.project.name} / {dashboard.account.platform}
                {dashboard.project.industry ? ` / ${dashboard.project.industry}` : ''}
              </p>
            </div>
            <div className="grid gap-2 text-sm text-muted md:text-right">
              <p>主页：{dashboard.account.homepageUrl || '未填写'}</p>
              <p>粉丝数：{dashboard.account.followerCount}</p>
              <p>状态：{dashboard.account.status}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <Metric label="快照数" value={String(dashboard.snapshots.length)} />
            <Metric label="对标数" value={String(dashboard.competitors.length)} />
            <Metric label="分析记录" value={String(dashboard.analysisRuns.length)} />
            <Metric label="运营方案" value={String(dashboard.operationPlans.length)} />
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="grid gap-6">
            <AccountIntelligenceWorkbench
              projectId={dashboard.project.id}
              accountId={dashboard.account.id}
              account={dashboard.account}
              snapshots={dashboard.snapshots}
              competitors={dashboard.competitors}
            />

            <Panel title="最近分析">
              {dashboard.latestAnalysisRun ? (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm text-muted">状态：{dashboard.latestAnalysisRun.status}</p>
                    <p className="mt-2 text-sm leading-7 text-text">{dashboard.latestAnalysisRun.summary || '暂无摘要。'}</p>
                  </div>
                  {latestResult ? <AnalysisResultView result={latestResult} /> : null}
                </div>
              ) : (
                <p className="text-sm text-muted">暂无分析记录。请先补齐账号资料和对标账号，再点击“开始分析”。</p>
              )}
            </Panel>

            <Panel title="最近运营方案">
              {dashboard.latestOperationPlan ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-lg font-semibold text-text">{dashboard.latestOperationPlan.title}</p>
                    <p className="mt-1 text-sm text-muted">状态：{dashboard.latestOperationPlan.status}</p>
                  </div>
                  <div className="grid gap-2">
                    {dashboard.latestOperationPlan.items.map((item) => (
                      <div key={item.id} className="rounded-lg border border-border bg-page px-4 py-3 text-sm">
                        <span className="font-semibold text-text">{item.title}</span>
                        <span className="ml-2 text-muted">({item.status})</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted">暂无运营方案。</p>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 content-start">
            <Panel title="账号概况">
              <div className="grid gap-3 text-sm text-muted">
                <p>账号名称：{dashboard.account.accountName || '未填写'}</p>
                <p>主页：{dashboard.account.homepageUrl || '未填写'}</p>
                <p>简介：{dashboard.account.bio || '未填写'}</p>
                <p>定位：{dashboard.account.positioning || '未填写'}</p>
                <p>受众：{dashboard.account.targetAudience || '未填写'}</p>
                <p>内容风格：{dashboard.account.contentStyle || '未填写'}</p>
                <p>转化目标：{dashboard.account.conversionGoal || '未填写'}</p>
                <p>粉丝数：{dashboard.account.followerCount}</p>
                <p>关注数：{dashboard.account.followingCount}</p>
                <p>内容数：{dashboard.account.contentCount}</p>
              </div>
            </Panel>

            <Panel title="对标账号">
              <div className="space-y-3">
                {dashboard.competitors.length ? (
                  dashboard.competitors.map((competitor) => (
                    <div key={competitor.id} className="rounded-lg border border-border bg-page px-4 py-3">
                      <p className="font-semibold text-text">{competitor.accountName}</p>
                      <p className="mt-1 text-sm text-muted">
                        {competitor.platform} / {competitor.confirmStatus} / {competitor.relationType}
                      </p>
                      {competitor.reason ? <p className="mt-2 text-sm text-muted">{competitor.reason}</p> : null}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted">暂无对标账号。请在左侧添加 3 个同类账号。</p>
                )}
              </div>
            </Panel>

            <Panel title="快照记录">
              <div className="space-y-3">
                {dashboard.snapshots.length ? (
                  dashboard.snapshots.map((snapshot) => (
                    <div key={snapshot.id} className="rounded-lg border border-border bg-page px-4 py-3">
                      <p className="font-semibold text-text">{snapshot.status}</p>
                      <p className="mt-1 text-sm text-muted">
                        {snapshot.capturedAt} / 粉丝 {snapshot.followerCount} / 关注 {snapshot.followingCount ?? 0} / 内容 {snapshot.contentCount}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted">暂无快照。请先保存账号资料。</p>
                )}
              </div>
            </Panel>

            <Panel title="平台能力">
              <div className="grid gap-3">
                <Toggle label="支持 URL 解析" value={dashboard.capabilities.resolveUrl} />
                <Toggle label="支持基础资料抓取" value={dashboard.capabilities.fetchProfile} />
                <Toggle label="支持近期内容抓取" value={dashboard.capabilities.fetchRecentContents} />
                <Toggle label="支持洞察数据" value={dashboard.capabilities.fetchInsights} />
                <Toggle label="支持竞品搜索" value={dashboard.capabilities.searchCompetitors} />
                <Toggle label="支持手工兜底" value={dashboard.capabilities.supportsManualFallback} />
              </div>
            </Panel>
          </div>
        </section>
      </div>
    </main>
  );
}

function AnalysisResultView({ result }: { result: AnalysisResult }) {
  return (
    <div className="grid gap-4">
      <ResultBlock
        title="账号定位诊断"
        items={[
          result.profileDiagnosis?.positioning,
          result.profileDiagnosis?.audience,
          result.profileDiagnosis?.conversion
        ]}
      />
      <ResultBlock title="内容优势" items={result.contentDiagnosis?.strengths} />
      <ResultBlock title="内容不足" items={result.contentDiagnosis?.weaknesses} />
      <ResultBlock title="对标发现" items={result.competitorBenchmark?.findings} />
      <ResultBlock title="关键差距" items={result.gapAnalysis?.criticalGaps} />
      <ResultBlock title="快速优化项" items={result.gapAnalysis?.quickWins} />
      <ResultBlock
        title="运营方向"
        items={[
          result.operationPlan?.strategy,
          result.operationPlan?.cadence,
          ...(result.operationPlan?.contentDirections ?? []),
          ...(result.operationPlan?.metrics ?? [])
        ]}
      />
    </div>
  );
}

function ResultBlock({ title, items }: { title: string; items?: Array<string | undefined> }) {
  const values = (items ?? []).filter(Boolean) as string[];
  if (!values.length) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-page p-4">
      <p className="text-sm font-bold text-text">{title}</p>
      <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
        {values.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-white px-4 py-4">
      <p className="text-xs font-semibold text-primary">{label}</p>
      <p className="mt-2 text-2xl font-bold text-text">{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-white p-6 shadow-card">
      <h2 className="text-lg font-bold text-text">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Toggle({ label, value }: { label: string; value: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-page px-4 py-3 text-sm">
      <span className="text-text">{label}</span>
      <span className={value ? 'font-semibold text-emerald-600' : 'font-semibold text-slate-500'}>
        {value ? '是' : '否'}
      </span>
    </div>
  );
}

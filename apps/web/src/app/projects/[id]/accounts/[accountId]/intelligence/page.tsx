import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AccountIntelligenceWorkbench } from '@/components/projects/account-intelligence-workbench';
import { DataConnectorPanel } from '@/components/projects/data-connector-panel';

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
  analysisProfiles: Array<{
    id: string;
    status: string;
    confidence: string;
    summary?: string | null;
    profileKind: string;
    profileJson: BusinessAnalysisProfile;
    sourceSummary?: {
      sourceType: string;
      sourceMethod?: string | null;
      confidence: string;
      evidenceIds?: string[] | null;
      analyzedAt: string;
      notes?: string | null;
    } | null;
    missingData?: string[] | null;
    evidenceIds?: string[] | null;
    createdAt: string;
    updatedAt: string;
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
  latestAnalysisProfile?: {
    id: string;
    status: string;
    confidence: string;
    summary?: string | null;
    profileKind: string;
    profileJson: BusinessAnalysisProfile;
    sourceSummary?: {
      sourceType: string;
      sourceMethod?: string | null;
      confidence: string;
      evidenceIds?: string[] | null;
      analyzedAt: string;
      notes?: string | null;
    } | null;
    missingData?: string[] | null;
    evidenceIds?: string[] | null;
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

type BusinessAnalysisProfile = {
  identity?: {
    accountName?: string;
    accountHandle?: string | null;
    accountHomepageUrl?: string | null;
  };
  sourceSummary?: {
    sourceType?: string;
    sourceMethod?: string | null;
    confidence?: string;
    evidenceIds?: string[] | null;
    analyzedAt?: string;
    notes?: string | null;
  };
  audienceProfile?: {
    primaryAudience?: string;
    secondaryAudiences?: string[];
    painPoints?: string[];
    motivations?: string[];
    objections?: string[];
    desiredOutcomes?: string[];
    decisionStage?: string;
  };
  businessProfile?: {
    businessType?: string;
    monetizationPaths?: string[];
    offerTypes?: string[];
    priceBand?: string;
    conversionGoal?: string;
    leadCapturePath?: string;
    salesModel?: string;
  };
  positioningProfile?: {
    positioningStatement?: string;
    coreValueProps?: string[];
    differentiationPoints?: string[];
    trustMechanisms?: string[];
    brandTone?: string;
  };
  contentProfile?: {
    contentPillars?: string[];
    contentFormats?: string[];
    hookStyles?: string[];
    ctaStyles?: string[];
    trustSignals?: string[];
    frequencyHint?: string;
  };
  competitorProfile?: {
    directCompetitors?: Array<{
      accountId?: string | null;
      accountName: string;
      reason: string;
    }>;
    benchmarkAccounts?: Array<{
      accountName: string;
      whyBenchmark: string;
    }>;
    competitiveEdge?: string;
  };
  diagnosis?: {
    strengths?: string[];
    weaknesses?: string[];
    opportunities?: string[];
    risks?: string[];
    missingData?: string[];
  };
  summary?: {
    mainConclusion?: string;
    keyRisks?: string[];
    keyOpportunities?: string[];
  };
  confidence?: {
    overall?: string;
    fields?: Record<string, string>;
  };
  lifecycle?: {
    status?: string;
    updatedAt?: string;
  };
};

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

type DashboardLoadResult = {
  data: IntelligenceDashboard | null;
  errorMessage: string | null;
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

async function loadProjectData<T>(path: string) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: 'no-store'
  });

  if (!response.ok) {
    return [] as T[];
  }

  const payload = (await response.json()) as { success: boolean; data: T[] };
  return payload.data ?? [];
}

async function loadDashboardSafe(projectId: string, accountId: string): Promise<DashboardLoadResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/intelligence`, {
      cache: 'no-store'
    });

    if (!response.ok) {
      if (response.status === 404) {
        notFound();
      }

      return {
        data: null,
        errorMessage: `加载账号智能面板失败：${response.status}`
      };
    }

    const payload = (await response.json()) as { success: boolean; data: IntelligenceDashboard };
    return {
      data: payload.data,
      errorMessage: null
    };
  } catch (error) {
    return {
      data: null,
      errorMessage: error instanceof Error ? error.message : '加载账号智能面板失败'
    };
  }
}

export default async function AccountIntelligencePage({ params }: PageProps) {
  const resolved = await params;
  const [dashboardResult, acquisitionJobs, evidence, observations] = await Promise.all([
    loadDashboardSafe(resolved.id, resolved.accountId),
    loadProjectData<DataAcquisitionJob>(`/projects/${resolved.id}/data-acquisition-jobs`),
    loadProjectData<DataEvidence>(`/projects/${resolved.id}/data-evidence`),
    loadProjectData<CompetitorObservation>(`/projects/${resolved.id}/competitor-observations`)
  ]);
  if (!dashboardResult.data) {
    return (
      <main className="min-h-screen bg-page px-6 py-8">
        <div className="mx-auto flex max-w-4xl flex-col gap-6">
          <section className="rounded-lg border border-border bg-white p-8 shadow-card">
            <p className="text-sm font-semibold text-primary">账号智能分析</p>
            <h1 className="mt-2 text-2xl font-bold text-text">面板加载失败</h1>
            <p className="mt-4 text-sm leading-7 text-muted">
              {dashboardResult.errorMessage || '加载账号智能面板失败。'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/projects/${resolved.id}/accounts/${resolved.accountId}/intelligence`}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                刷新重试
              </Link>
              <Link
                href={`/projects/${resolved.id}`}
                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text"
              >
                返回项目页
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const dashboard = dashboardResult.data;
  const latestResult = dashboard.latestAnalysisRun?.result ?? null;
  const latestProfile = dashboard.latestAnalysisProfile?.profileJson ?? null;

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
            <Metric label="商业画像" value={String(dashboard.analysisProfiles.length)} />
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

            <DataConnectorPanel
              projectId={dashboard.project.id}
              accountId={dashboard.account.id}
              platform={dashboard.account.platform}
              competitors={dashboard.competitors}
              acquisitionJobs={acquisitionJobs}
              evidence={evidence}
              observations={observations}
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

            <Panel title="商业画像">
              {dashboard.latestAnalysisProfile ? (
                <div className="space-y-5">
                  <div className="grid gap-3 md:grid-cols-3">
                    <InfoPill label="状态" value={dashboard.latestAnalysisProfile.status} />
                    <InfoPill label="置信度" value={dashboard.latestAnalysisProfile.confidence} />
                    <InfoPill label="画像类型" value={dashboard.latestAnalysisProfile.profileKind} />
                  </div>
                  <p className="text-sm leading-7 text-text">{dashboard.latestAnalysisProfile.summary || '暂无画像摘要。'}</p>
                  <BusinessAnalysisProfileView profile={latestProfile} />
                </div>
              ) : (
                <p className="text-sm text-muted">暂无商业画像。执行一次账号分析后会自动生成。</p>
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

function BusinessAnalysisProfileView({ profile }: { profile: BusinessAnalysisProfile | null }) {
  if (!profile) {
    return null;
  }

  return (
    <div className="grid gap-4">
      <ProfileSection title="受众画像">
        <ProfileLine label="核心人群" value={profile.audienceProfile?.primaryAudience} />
        <ProfileLine label="痛点" value={joinProfileText(profile.audienceProfile?.painPoints)} />
        <ProfileLine label="动机" value={joinProfileText(profile.audienceProfile?.motivations)} />
        <ProfileLine label="异议" value={joinProfileText(profile.audienceProfile?.objections)} />
        <ProfileLine label="期望结果" value={joinProfileText(profile.audienceProfile?.desiredOutcomes)} />
        <ProfileLine label="决策阶段" value={profile.audienceProfile?.decisionStage} />
      </ProfileSection>

      <ProfileSection title="商业模式">
        <ProfileLine label="业务类型" value={profile.businessProfile?.businessType} />
        <ProfileLine label="变现路径" value={joinProfileText(profile.businessProfile?.monetizationPaths)} />
        <ProfileLine label="产品/服务" value={joinProfileText(profile.businessProfile?.offerTypes)} />
        <ProfileLine label="价格带" value={profile.businessProfile?.priceBand} />
        <ProfileLine label="转化目标" value={profile.businessProfile?.conversionGoal} />
        <ProfileLine label="留资路径" value={profile.businessProfile?.leadCapturePath} />
        <ProfileLine label="销售模型" value={profile.businessProfile?.salesModel} />
      </ProfileSection>

      <ProfileSection title="定位信息">
        <ProfileLine label="定位陈述" value={profile.positioningProfile?.positioningStatement} />
        <ProfileLine label="核心价值" value={joinProfileText(profile.positioningProfile?.coreValueProps)} />
        <ProfileLine label="差异点" value={joinProfileText(profile.positioningProfile?.differentiationPoints)} />
        <ProfileLine label="信任机制" value={joinProfileText(profile.positioningProfile?.trustMechanisms)} />
        <ProfileLine label="品牌语气" value={profile.positioningProfile?.brandTone} />
      </ProfileSection>

      <ProfileSection title="内容策略">
        <ProfileLine label="内容支柱" value={joinProfileText(profile.contentProfile?.contentPillars)} />
        <ProfileLine label="内容形式" value={joinProfileText(profile.contentProfile?.contentFormats)} />
        <ProfileLine label="标题钩子" value={joinProfileText(profile.contentProfile?.hookStyles)} />
        <ProfileLine label="CTA" value={joinProfileText(profile.contentProfile?.ctaStyles)} />
        <ProfileLine label="信任信号" value={joinProfileText(profile.contentProfile?.trustSignals)} />
        <ProfileLine label="发布节奏" value={profile.contentProfile?.frequencyHint} />
      </ProfileSection>

      <ProfileSection title="竞争判断">
        <ProfileLine label="直接对标" value={joinProfileText(profile.competitorProfile?.directCompetitors?.map((item) => item.accountName))} />
        <ProfileLine label="参考账号" value={joinProfileText(profile.competitorProfile?.benchmarkAccounts?.map((item) => `${item.accountName}：${item.whyBenchmark}`))} />
        <ProfileLine label="竞争优势" value={profile.competitorProfile?.competitiveEdge} />
      </ProfileSection>

      <ProfileSection title="诊断结论">
        <ProfileLine label="优势" value={joinProfileText(profile.diagnosis?.strengths)} />
        <ProfileLine label="不足" value={joinProfileText(profile.diagnosis?.weaknesses)} />
        <ProfileLine label="机会" value={joinProfileText(profile.diagnosis?.opportunities)} />
        <ProfileLine label="风险" value={joinProfileText(profile.diagnosis?.risks)} />
        <ProfileLine label="待补充信息" value={joinProfileText(profile.diagnosis?.missingData)} />
      </ProfileSection>

      <ProfileSection title="置信度">
        <ProfileLine label="主结论" value={profile.summary?.mainConclusion} />
        <ProfileLine label="关键机会" value={joinProfileText(profile.summary?.keyOpportunities)} />
        <ProfileLine label="关键风险" value={joinProfileText(profile.summary?.keyRisks)} />
        <ProfileLine label="总体置信度" value={profile.confidence?.overall} />
      </ProfileSection>
    </div>
  );
}

function ProfileSection({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-page p-4">
      <p className="text-sm font-bold text-text">{title}</p>
      <div className="mt-3 grid gap-2 text-sm leading-6 text-muted">{children}</div>
    </div>
  );
}

function ProfileLine({ label, value }: { label: string; value?: string | null }) {
  if (!value) {
    return null;
  }

  return (
    <p>
      <span className="font-semibold text-text">{label}：</span>
      <span>{value}</span>
    </p>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-page px-4 py-3">
      <p className="text-xs font-semibold text-primary">{label}</p>
      <p className="mt-1 text-sm font-semibold text-text">{value}</p>
    </div>
  );
}

function joinProfileText(values?: Array<string | null | undefined>) {
  return (values ?? []).filter(Boolean).join('、');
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

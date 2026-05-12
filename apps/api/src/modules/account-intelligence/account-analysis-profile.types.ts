export type ProfileConfidence = 'high' | 'medium' | 'low' | 'unknown';

export type ProfileLifecycleStatus = 'draft' | 'partial' | 'ready' | 'verified';

export type AccountAnalysisProfile = {
  identity: {
    projectId: string;
    accountId: string;
    accountName: string;
    accountHandle?: string | null;
    accountHomepageUrl?: string | null;
  };
  sourceSummary: {
    sourceType: string;
    sourceMethod?: string | null;
    confidence: ProfileConfidence;
    evidenceIds: string[];
    analyzedAt: string;
    notes?: string | null;
  };
  audienceProfile: {
    primaryAudience: string;
    secondaryAudiences: string[];
    painPoints: string[];
    motivations: string[];
    objections: string[];
    desiredOutcomes: string[];
    decisionStage: string;
  };
  businessProfile: {
    businessType: string;
    monetizationPaths: string[];
    offerTypes: string[];
    priceBand: string;
    conversionGoal: string;
    leadCapturePath: string;
    salesModel: string;
  };
  positioningProfile: {
    positioningStatement: string;
    coreValueProps: string[];
    differentiationPoints: string[];
    trustMechanisms: string[];
    brandTone: string;
  };
  contentProfile: {
    contentPillars: string[];
    contentFormats: string[];
    hookStyles: string[];
    ctaStyles: string[];
    trustSignals: string[];
    frequencyHint: string;
  };
  competitorProfile: {
    directCompetitors: Array<{
      accountId?: string | null;
      accountName: string;
      reason: string;
    }>;
    benchmarkAccounts: Array<{
      accountName: string;
      whyBenchmark: string;
    }>;
    competitiveEdge: string;
  };
  diagnosis: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    risks: string[];
    missingData: string[];
  };
  summary: {
    mainConclusion: string;
    keyRisks: string[];
    keyOpportunities: string[];
  };
  confidence: {
    overall: ProfileConfidence;
    fields: Record<string, ProfileConfidence>;
  };
  lifecycle: {
    status: ProfileLifecycleStatus;
    updatedAt: string;
  };
};


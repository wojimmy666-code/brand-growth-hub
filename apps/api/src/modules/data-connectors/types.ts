import type { SupportedPlatform } from '../account-intelligence/account-connectors';

export type DataSourceType =
  | 'manual_input'
  | 'browser_observation'
  | 'official_api'
  | 'platform_export'
  | 'screenshot_analysis'
  | 'third_party_import'
  | 'internal_history'
  | 'url_resolution';

export type DataTargetType =
  | 'own_account_profile'
  | 'own_account_contents'
  | 'competitor_profile'
  | 'competitor_contents'
  | 'platform_trend'
  | 'third_party_report';

export type DataConfidence = 'high' | 'medium' | 'low' | 'unknown';

export type AccountResolution = {
  platform: SupportedPlatform;
  profileUrl: string;
  handle: string | null;
  accountName: string;
  confidence: number;
  sourceType: DataSourceType;
  sourceMethod: string;
  nextAction: 'manual_completion' | 'browser_observation' | 'manual_review' | 'none';
  reasoning: string;
};

export type ConnectorDescriptor = {
  sourceType: DataSourceType;
  label: string;
  sourceMethod: string;
  supportsEvidence: boolean;
};

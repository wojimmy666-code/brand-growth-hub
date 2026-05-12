import { Injectable } from '@nestjs/common';
import { ConnectorDescriptor, DataSourceType } from './types';

@Injectable()
export class DataConnectorRegistry {
  private readonly descriptors: Record<DataSourceType, ConnectorDescriptor> = {
    manual_input: {
      sourceType: 'manual_input',
      label: '手工录入',
      sourceMethod: 'manual_form',
      supportsEvidence: true
    },
    browser_observation: {
      sourceType: 'browser_observation',
      label: '浏览器观察',
      sourceMethod: 'browser_agent',
      supportsEvidence: true
    },
    official_api: {
      sourceType: 'official_api',
      label: '官方 API',
      sourceMethod: 'official_api',
      supportsEvidence: true
    },
    platform_export: {
      sourceType: 'platform_export',
      label: '平台导出',
      sourceMethod: 'file_import',
      supportsEvidence: true
    },
    screenshot_analysis: {
      sourceType: 'screenshot_analysis',
      label: '截图识别',
      sourceMethod: 'ocr',
      supportsEvidence: true
    },
    third_party_import: {
      sourceType: 'third_party_import',
      label: '第三方导入',
      sourceMethod: 'third_party_sync',
      supportsEvidence: true
    },
    internal_history: {
      sourceType: 'internal_history',
      label: '内部历史',
      sourceMethod: 'internal_sync',
      supportsEvidence: false
    },
    url_resolution: {
      sourceType: 'url_resolution',
      label: '链接解析',
      sourceMethod: 'url_resolution',
      supportsEvidence: false
    }
  };

  get(sourceType: DataSourceType) {
    return this.descriptors[sourceType];
  }

  list() {
    return Object.values(this.descriptors);
  }
}

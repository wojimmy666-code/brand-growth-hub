import { Injectable } from '@nestjs/common';

@Injectable()
export class ManualInputConnector {
  normalizeSnapshotInput<T extends Record<string, unknown>>(input: T) {
    return {
      sourceType: 'manual_input' as const,
      sourceMethod: 'manual_form',
      confidence: 'high' as const,
      confirmedByUser: true,
      rawJson: input
    };
  }
}

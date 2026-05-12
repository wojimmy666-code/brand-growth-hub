import { Injectable } from '@nestjs/common';

@Injectable()
export class BrowserObservationConnector {
  normalizeObservation<T extends Record<string, unknown>>(input: T) {
    return {
      sourceType: 'browser_observation' as const,
      sourceMethod: 'browser_agent',
      confidence: 'medium' as const,
      confirmedByUser: false,
      rawJson: input
    };
  }
}

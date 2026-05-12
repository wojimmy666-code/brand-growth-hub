import { Injectable } from '@nestjs/common';
import { normalizeProfileUrl, resolveAccountUrl } from '../account-intelligence/account-connectors';
import { AccountResolution } from './types';

@Injectable()
export class AccountResolverConnector {
  resolve(url: string): AccountResolution {
    const resolved = resolveAccountUrl(url);
    const normalizedProfileUrl = normalizeProfileUrl(resolved.profileUrl);

    const nextAction = this.pickNextAction(resolved.platform, resolved.handle, resolved.confidence);
    const reasoning =
      resolved.platform === 'unknown'
        ? 'The URL can only be normalized. Platform and handle still need manual completion.'
        : resolved.handle
          ? 'The URL can be normalized to a platform profile and a candidate handle.'
          : 'The URL identifies a platform, but the account handle still needs manual completion or observation.';

    return {
      platform: resolved.platform,
      profileUrl: normalizedProfileUrl,
      handle: resolved.handle,
      accountName: resolved.accountName,
      confidence: resolved.confidence,
      sourceType: 'url_resolution',
      sourceMethod: this.pickSourceMethod(resolved.platform, resolved.handle),
      nextAction,
      reasoning
    };
  }

  private pickSourceMethod(platform: string, handle: string | null) {
    if (platform === 'unknown') {
      return 'hostname_parse';
    }

    if (platform === 'xiaohongshu' && !handle) {
      return 'short_link_placeholder';
    }

    if (handle) {
      return 'profile_path_parse';
    }

    return 'platform_hint';
  }

  private pickNextAction(platform: string, handle: string | null, confidence: number) {
    if (platform === 'unknown') {
      return 'manual_review';
    }

    if (!handle || confidence < 0.8) {
      return 'manual_completion';
    }

    return 'none';
  }
}

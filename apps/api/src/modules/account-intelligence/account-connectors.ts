export type SupportedPlatform =
  | 'douyin'
  | 'xiaohongshu'
  | 'zhihu'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'weibo'
  | 'x'
  | 'unknown';

export type ResolvedAccountUrl = {
  platform: SupportedPlatform;
  handle: string | null;
  profileUrl: string;
  confidence: number;
  accountName: string;
};

export type PlatformCapability = {
  resolveUrl: boolean;
  fetchProfile: boolean;
  fetchRecentContents: boolean;
  fetchInsights: boolean;
  searchCompetitors: boolean;
  requiresOAuth: boolean;
  requiresBusinessAccount: boolean;
  supportsManualFallback: boolean;
};

export const PLATFORM_CAPABILITIES: Record<SupportedPlatform, PlatformCapability> = {
  douyin: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: true,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  xiaohongshu: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: false,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  zhihu: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: false,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  tiktok: {
    resolveUrl: true,
    fetchProfile: true,
    fetchRecentContents: true,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: true,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  instagram: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: true,
    searchCompetitors: false,
    requiresOAuth: true,
    requiresBusinessAccount: true,
    supportsManualFallback: true
  },
  facebook: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: true,
    searchCompetitors: false,
    requiresOAuth: true,
    requiresBusinessAccount: true,
    supportsManualFallback: true
  },
  weibo: {
    resolveUrl: true,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: false,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  x: {
    resolveUrl: true,
    fetchProfile: true,
    fetchRecentContents: true,
    fetchInsights: false,
    searchCompetitors: true,
    requiresOAuth: true,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  },
  unknown: {
    resolveUrl: false,
    fetchProfile: false,
    fetchRecentContents: false,
    fetchInsights: false,
    searchCompetitors: false,
    requiresOAuth: false,
    requiresBusinessAccount: false,
    supportsManualFallback: true
  }
};

export function resolveAccountUrl(inputUrl: string): ResolvedAccountUrl {
  let parsed: URL;

  try {
    parsed = new URL(inputUrl);
  } catch {
    throw new Error(`Invalid account url: ${inputUrl}`);
  }

  const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const pathSegments = parsed.pathname.split('/').filter(Boolean);
  const firstSegment = pathSegments[0] ?? '';
  const secondSegment = pathSegments[1] ?? '';

  if (hostname.includes('douyin.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('douyin', handle, parsed.toString(), 0.92);
  }

  if (hostname.includes('xhslink.com')) {
    return buildResolvedAccount('xiaohongshu', null, parsed.toString(), 0.72, '小红书账号（待补充）');
  }

  if (hostname.includes('xiaohongshu.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('xiaohongshu', handle, parsed.toString(), 0.9, handle ? `小红书账号 ${handle}` : '小红书账号（待补充）');
  }

  if (hostname.includes('zhihu.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('zhihu', handle, parsed.toString(), 0.92);
  }

  if (hostname.includes('tiktok.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('tiktok', handle, parsed.toString(), 0.98);
  }

  if (hostname.includes('instagram.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('instagram', handle, parsed.toString(), 0.98);
  }

  if (hostname.includes('facebook.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('facebook', handle, parsed.toString(), 0.84);
  }

  if (hostname.includes('weibo.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('weibo', handle, parsed.toString(), 0.9);
  }

  if (hostname.includes('x.com') || hostname.includes('twitter.com')) {
    const handle = extractHandle(pathSegments);
    return buildResolvedAccount('x', handle, parsed.toString(), 0.96);
  }

  return buildResolvedAccount('unknown', extractHandle(pathSegments) || hostname, parsed.toString(), 0.4);

  function extractHandle(segments: string[]) {
    const values = segments.filter((segment) => !['user', 'profile', 'people', 'video', 'reels', 'u'].includes(segment));
    const candidate = values[0] ?? '';

    if (candidate.startsWith('@')) {
      return candidate.slice(1);
    }

    if (candidate === 'profile.php') {
      return parsed.searchParams.get('id') ?? null;
    }

    if (candidate) {
      return candidate;
    }

    if (segments[0] === 'user' && segments[1]) {
      return segments[1];
    }

    if (segments[0] === 'profile' && segments[1]) {
      return segments[1];
    }

    if (segments[0] === 'people' && segments[1]) {
      return segments[1];
    }

    return null;
  }
}

export function normalizeProfileUrl(url: string) {
  try {
    return new URL(url).toString();
  } catch {
    return url.trim();
  }
}

function buildResolvedAccount(
  platform: SupportedPlatform,
  handle: string | null,
  profileUrl: string,
  confidence: number,
  accountName?: string
): ResolvedAccountUrl {
  const resolvedName = accountName || (handle ? `${platform} ${handle}` : new URL(profileUrl).hostname.replace(/^www\./, ''));

  return {
    platform,
    handle,
    profileUrl,
    confidence,
    accountName: resolvedName
  };
}

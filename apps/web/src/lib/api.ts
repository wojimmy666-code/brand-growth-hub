import type { ApiResponse } from '@bgh/shared';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

export type LoginInput = {
  username: string;
  password: string;
};

export type LoginResult = {
  accessToken: string;
  user: {
    id: string;
    username: string;
    displayName: string | null;
    roleCode: string;
  };
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    }
  });
  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.error?.message ?? '请求失败');
  }

  return payload.data;
}

export function login(input: LoginInput) {
  return request<LoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

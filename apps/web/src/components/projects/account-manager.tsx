'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountItem = {
  id: string;
  platform: string;
  accountName: string;
  status: string;
  homepageUrl?: string | null;
  handle?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  verified?: boolean;
  positioning?: string | null;
  targetAudience?: string | null;
  contentStyle?: string | null;
  conversionGoal?: string | null;
  followerCount: number;
  followingCount?: number;
  contentCount?: number;
  extra?: unknown;
};

type Props = {
  projectId: string;
  accounts: AccountItem[];
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/api';

type AccountFormState = {
  platform: string;
  accountName: string;
  homepageUrl: string;
  positioning: string;
  targetAudience: string;
  contentStyle: string;
  conversionGoal: string;
  followerCount: number;
  status: 'active' | 'inactive';
};

const emptyForm: AccountFormState = {
  platform: '',
  accountName: '',
  homepageUrl: '',
  positioning: '',
  targetAudience: '',
  contentStyle: '',
  conversionGoal: '',
  followerCount: 0,
  status: 'active'
};

export function AccountManager({ projectId, accounts: initialAccounts }: Props) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [isOpen, setIsOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<AccountFormState>(emptyForm);

  const editingAccount = useMemo(() => accounts.find((item) => item.id === editingAccountId) ?? null, [accounts, editingAccountId]);

  function openCreateModal() {
    setEditingAccountId(null);
    setForm(emptyForm);
    setIsOpen(true);
    setError(null);
  }

  function openEditModal(account: AccountItem) {
    setEditingAccountId(account.id);
    setForm({
      platform: account.platform,
      accountName: account.accountName,
      homepageUrl: account.homepageUrl ?? '',
      positioning: account.positioning ?? '',
      targetAudience: account.targetAudience ?? '',
      contentStyle: account.contentStyle ?? '',
      conversionGoal: account.conversionGoal ?? '',
      followerCount: account.followerCount,
      status: account.status === 'inactive' ? 'inactive' : 'active'
    });
    setIsOpen(true);
    setError(null);
  }

  async function saveAccount() {
    setSaving(true);
    setError(null);

    try {
      const isEditing = Boolean(editingAccountId);
      const response = await fetch(
        isEditing
          ? `${API_BASE_URL}/projects/${projectId}/accounts/${editingAccountId}`
          : `${API_BASE_URL}/projects/${projectId}/accounts`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            homepageUrl: form.homepageUrl || undefined,
            positioning: form.positioning || undefined,
            targetAudience: form.targetAudience || undefined,
            contentStyle: form.contentStyle || undefined,
            conversionGoal: form.conversionGoal || undefined
          })
        }
      );

      if (!response.ok) {
        throw new Error(`保存账号失败: ${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: AccountItem };
      const nextAccount = payload.data;
      setAccounts((current) => {
        if (isEditing) {
          return current.map((item) => (item.id === nextAccount.id ? nextAccount : item));
        }
        return [nextAccount, ...current];
      });

      setIsOpen(false);
      setEditingAccountId(null);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存账号失败');
    } finally {
      setSaving(false);
    }
  }

  async function deactivateAccount(accountId: string) {
    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}/accounts/${accountId}/deactivate`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error(`停用账号失败: ${response.status}`);
      }

      const payload = (await response.json()) as { success: boolean; data: AccountItem };
      setAccounts((current) => current.map((item) => (item.id === payload.data.id ? payload.data : item)));
      router.refresh();
    } catch (deactivateError) {
      setError(deactivateError instanceof Error ? deactivateError.message : '停用账号失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-white p-6 shadow-card">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text">账号</h2>
          <p className="mt-2 text-sm text-muted">当前项目下绑定的社交媒体账号。</p>
        </div>
        <button onClick={openCreateModal} className="rounded-2xl bg-text px-4 py-2 text-sm font-bold text-white">
          添加账号
        </button>
      </div>

      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

      {accounts.length ? (
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => {
            const publicProfile = getPublicProfile(account.extra);
            const homepageLabel = publicProfile.homepageUrl ?? account.homepageUrl ?? '未填写';
            const bioLabel = publicProfile.bio ?? account.bio ?? '未填写';
            const followersLabel = publicProfile.followerCountLabel ?? String(account.followerCount);
            const followingLabel = publicProfile.followingCountLabel ?? (account.followingCount !== undefined ? String(account.followingCount) : '未补充');
            const contentLabel = publicProfile.contentCountLabel ?? '待补充';

            return (
              <article key={account.id} className="rounded-3xl border border-border bg-page p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">{account.platform}</p>
                    <h3 className="mt-1 text-base font-bold text-text">{account.accountName}</h3>
                  </div>
                  <Tag tone={account.status === 'active' ? 'success' : 'muted'}>
                    {account.status === 'active' ? '启用' : '停用'}
                  </Tag>
                </div>

                <div className="mt-4 grid gap-2 text-sm text-muted">
                  <p>账号名：{publicProfile.accountName ?? account.accountName}</p>
                  <p>关注数：{followingLabel}</p>
                  <p>内容数：{contentLabel}</p>
                  <p>粉丝数：{followersLabel}</p>
                  <p>主页：{homepageLabel}</p>
                  <p>简介：{bioLabel}</p>
                  <p>定位：{account.positioning || '未填写'}</p>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => openEditModal(account)}
                    className="flex-1 rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => void deactivateAccount(account.id)}
                    disabled={saving || account.status === 'inactive'}
                    className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    停用
                  </button>
                  <button
                    onClick={() => router.push(`/projects/${projectId}/accounts/${account.id}/intelligence`)}
                    className="flex-1 rounded-xl border border-border bg-white px-4 py-2 text-sm font-bold text-text"
                  >
                    分析
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-3xl border border-dashed border-border bg-page p-8 text-center">
          <p className="text-sm font-semibold text-text">还没有账号</p>
          <p className="mt-2 text-sm leading-6 text-muted">先绑定一个平台账号，后续内容任务和日历会直接引用这里的数据。</p>
        </div>
      )}

      {isOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-xl flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-text">{editingAccount ? '编辑账号' : '添加账号'}</h3>
                <p className="mt-2 text-sm text-muted">维护当前项目绑定的社交平台账号信息。</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="rounded-full border border-border px-3 py-1 text-sm">
                关闭
              </button>
            </div>

            <div className="mt-6 grid gap-4 overflow-y-auto pb-6">
              <Field label="平台">
                <input
                  value={form.platform}
                  onChange={(event) => setForm({ ...form, platform: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="xiaohongshu / douyin / tiktok"
                />
              </Field>
              <Field label="账号名称">
                <input
                  value={form.accountName}
                  onChange={(event) => setForm({ ...form, accountName: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="Demo Beauty 官方号"
                />
              </Field>
              <Field label="主页链接">
                <input
                  value={form.homepageUrl}
                  onChange={(event) => setForm({ ...form, homepageUrl: event.target.value })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="可选"
                />
              </Field>
              <Field label="账号定位">
                <textarea
                  value={form.positioning}
                  onChange={(event) => setForm({ ...form, positioning: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="这个账号负责什么"
                />
              </Field>
              <Field label="目标受众">
                <textarea
                  value={form.targetAudience}
                  onChange={(event) => setForm({ ...form, targetAudience: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="这个账号面向谁"
                />
              </Field>
              <Field label="内容风格">
                <textarea
                  value={form.contentStyle}
                  onChange={(event) => setForm({ ...form, contentStyle: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="图文、口语化、专业风格"
                />
              </Field>
              <Field label="转化目标">
                <textarea
                  value={form.conversionGoal}
                  onChange={(event) => setForm({ ...form, conversionGoal: event.target.value })}
                  className="min-h-24 w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                  placeholder="私信、加购、进店等"
                />
              </Field>
              <Field label="粉丝数">
                <input
                  type="number"
                  min={0}
                  value={form.followerCount}
                  onChange={(event) => setForm({ ...form, followerCount: Number(event.target.value || 0) })}
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                />
              </Field>
              <Field label="状态">
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value === 'inactive' ? 'inactive' : 'active' })
                  }
                  className="w-full rounded-2xl border border-border px-4 py-3 text-sm outline-none"
                >
                  <option value="active">启用</option>
                  <option value="inactive">停用</option>
                </select>
              </Field>
            </div>

            {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p> : null}

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted">{editingAccount ? '编辑已有账号' : '创建新账号'}</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setIsOpen(false)}
                  className="rounded-2xl border border-border px-5 py-3 text-sm font-bold text-text"
                >
                  取消
                </button>
                <button
                  onClick={() => void saveAccount()}
                  disabled={saving || !form.accountName.trim()}
                  className="rounded-2xl bg-text px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? '保存中...' : '保存修改'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-text">{label}</span>
      {children}
    </label>
  );
}

function Tag({ tone, children }: { tone: 'success' | 'muted'; children: React.ReactNode }) {
  return (
    <span
      className={
        tone === 'success'
          ? 'rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'
          : 'rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500'
      }
    >
      {children}
    </span>
  );
}

function getPublicProfile(extra: unknown) {
  if (!extra || typeof extra !== 'object') {
    return {};
  }

  const profile = (extra as { publicProfile?: Record<string, unknown> }).publicProfile;
  if (!profile || typeof profile !== 'object') {
    return {};
  }

  return {
    accountName: typeof profile.accountName === 'string' ? profile.accountName : undefined,
    homepageUrl: typeof profile.homepageUrl === 'string' ? profile.homepageUrl : undefined,
    bio: typeof profile.bio === 'string' ? profile.bio : undefined,
    followerCountLabel: typeof profile.followerCountLabel === 'string' ? profile.followerCountLabel : undefined,
    followingCountLabel: typeof profile.followingCountLabel === 'string' ? profile.followingCountLabel : undefined,
    contentCountLabel: typeof profile.contentCountLabel === 'string' ? profile.contentCountLabel : undefined
  };
}

'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { login } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123456');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const result = await login({ username, password });
      window.localStorage.setItem('bgh_token', result.accessToken);
      router.push('/dashboard');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '登录失败');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#ffffff_0,#f6f7fb_38%,#eef2ff_100%)] px-6 py-10">
      <section className="mx-auto grid min-h-[calc(100vh-80px)] max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="mb-8 inline-flex rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold text-primary shadow-sm">
            AI Brand Growth MVP
          </div>
          <h1 className="max-w-3xl text-5xl font-extrabold tracking-tight text-text">
            多项目 AI 营销内容生产与复盘后台
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">
            MVP 阶段先跑通项目资料、AI 内容生成、内容任务、日历、数据录入和 AI 复盘闭环。
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-card border border-border bg-white p-8 shadow-card">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-text">管理员登录</h2>
            <p className="mt-2 text-sm text-muted">使用 seed 账号进入后台工作台。</p>
          </div>

          <label className="block text-sm font-semibold text-text" htmlFor="username">
            用户名
          </label>
          <input
            id="username"
            className="mt-2 w-full rounded-2xl border border-border px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
          />

          <label className="mt-5 block text-sm font-semibold text-text" htmlFor="password">
            密码
          </label>
          <input
            id="password"
            className="mt-2 w-full rounded-2xl border border-border px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />

          {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p> : null}

          <button
            className="mt-7 w-full rounded-2xl bg-text px-5 py-3 font-bold text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? '登录中...' : '进入系统'}
          </button>
        </form>
      </section>
    </main>
  );
}

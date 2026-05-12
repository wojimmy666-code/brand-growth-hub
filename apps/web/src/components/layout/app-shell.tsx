import Link from 'next/link';
import { PropsWithChildren } from 'react';

const navItems = [
  { href: '/dashboard', label: '总览' },
  { href: '/projects', label: '项目' },
  { href: '/content', label: '内容' },
  { href: '/calendar', label: '日历' },
  { href: '/prompts', label: 'Prompt' },
  { href: '/settings', label: '设置' }
];

export function AppShell({ children }: PropsWithChildren) {
  return (
    <main className="min-h-screen bg-page">
      <header className="sticky top-0 z-20 border-b border-border bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between px-5">
          <Link href="/dashboard" className="text-lg font-extrabold tracking-tight text-text">
            AI Brand Growth
          </Link>
          <nav className="hidden items-center gap-2 rounded-full bg-page p-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-2 text-sm font-semibold text-muted transition hover:bg-white hover:text-primary hover:shadow-sm"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-text text-sm font-bold text-white">
            管
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8">{children}</div>
    </main>
  );
}

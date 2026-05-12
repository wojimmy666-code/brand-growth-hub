import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Brand Growth',
  description: 'AI 品牌增长操作系统 MVP'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

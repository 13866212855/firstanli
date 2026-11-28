import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: '初中信息科技教学创新案例智能生成与导出系统',
  description:
    '帮助一线初中信息科技教师一键生成、在线精修并规范导出符合新课程背景下教学创新案例征集规范的整套参赛材料（Word/PDF/PPTX/300dpi结构图）。',
  openGraph: {
    title: '初中信息科技教学创新案例智能生成与导出系统',
    description:
      '对齐《义务教育信息科技课程标准（2022年版）》的一站式教学创新案例智能生成与规范导出平台。',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '初中信息科技教学创新案例智能生成与导出系统',
    description:
      '对齐《义务教育信息科技课程标准（2022年版）》的一站式教学创新案例智能生成与规范导出平台。',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="bg-slate-50 text-slate-900 antialiased selection:bg-sky-100 selection:text-sky-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}

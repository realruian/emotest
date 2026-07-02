import type { Metadata, Viewport } from 'next'
import { Manrope, Newsreader } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

/* Newsreader：衬线 display 字体，用于英文 hero 标题、品牌点缀 */
const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
})

/* Manrope：几何无衬线，用于 wordmark / 数字编号 / 英文 label */
const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
  weight: ['300', '400', '500', '600'],
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#F3F2F8',
}

export const metadata: Metadata = {
  /* metadataBase 决定所有相对路径（OG 图、icon）拼到哪个域名上。
     不设置会用 Vercel 默认域名，分享出去的预览图就走旧域 */
  metadataBase: new URL('https://realruian.com'),
  title: 'EMOTEST',
  description: '一组会记得你的 AI 朋友。每个 ta 都有独立聊天、长期记忆和慢慢变熟的关系。',
  openGraph: {
    title: 'EMOTEST',
    description: '一组会记得你的 AI 朋友。每个 ta 都有独立聊天、长期记忆和慢慢变熟的关系。',
    url: 'https://realruian.com',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="zh-CN"
      className={`h-full ${newsreader.variable} ${manrope.variable}`}
    >
      <body className="h-full text-text antialiased font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  )
}

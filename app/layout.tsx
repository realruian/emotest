import type { Metadata, Viewport } from 'next'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#F3F2F8',
}

export const metadata: Metadata = {
  title: 'EMOTEST',
  description: '你的 AI 情感陪伴，随时倾听，永远记得你说过的话。',
  openGraph: {
    title: 'EMOTEST',
    description: '你的 AI 情感陪伴，随时倾听，永远记得你说过的话。',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="h-full text-text antialiased font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  )
}

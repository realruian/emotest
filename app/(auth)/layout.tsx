import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'

/* Auth 区域 layout：液态玻璃卡片浮于背景 mesh 之上，与主 app 视觉统一 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <LiquidCard className="relative w-full max-w-sm rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.10)]">
        {/* 右上角关闭：返回 landing。样式对齐聊天页的清除按钮，
            top/right 跟 LiquidCard 的 p-8 留白错开一点，看起来"贴边但不出框" */}
        <Link
          href="/"
          aria-label="返回首页"
          title="返回首页"
          className="absolute top-4 right-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/40 border border-border text-muted transition-colors duration-micro ease-soft hover:bg-white/55"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="6" y1="18" x2="18" y2="6" />
          </svg>
        </Link>
        {children}
      </LiquidCard>
    </div>
  )
}

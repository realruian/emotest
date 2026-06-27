import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'
import { ShareButton } from '@/components/layout/share-button'

/* App 区域 layout：顶部导航 + 液态玻璃卡片 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* 顶部全局导航。logo 也作为返回聊天的入口 */}
      <header className="flex shrink-0 items-center justify-between px-5 py-4 sm:px-10 sm:py-5">
        <Link
          href="/chat"
          className="select-none text-xs font-medium tracking-[0.3em] text-text/40 transition-colors duration-150 hover:text-text"
        >
          E M O T E S T
        </Link>
        <nav className="flex items-center gap-5 sm:gap-7">
          <Link
            href="/chat"
            className="text-sm text-muted transition-colors duration-150 hover:text-text"
          >
            对话
          </Link>
          <Link
            href="/memory"
            className="text-sm text-muted transition-colors duration-150 hover:text-text"
          >
            记忆档案
          </Link>
          <Link
            href="/settings"
            className="text-sm text-muted transition-colors duration-150 hover:text-text"
          >
            设置
          </Link>
          <ShareButton />
        </nav>
      </header>

      {/* 液态玻璃卡片容器 */}
      <main className="flex flex-1 min-h-0 flex-col items-center p-5 sm:p-14">
        <LiquidCard className="flex w-full flex-1 min-h-0 max-w-[640px] rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_12px_48px_rgba(0,0,0,0.10)]">
          {children}
        </LiquidCard>
      </main>
    </div>
  )
}

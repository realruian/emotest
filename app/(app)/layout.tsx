import Link from 'next/link'

/* App 区域 layout：顶部导航 + 居中白色卡片 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* 顶部全局导航 */}
      <header className="flex shrink-0 items-center justify-between px-10 py-5">
        <span className="select-none text-xs font-medium tracking-[0.3em] text-text/40">
          E M O T E S T
        </span>
        <nav className="flex items-center gap-7">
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
        </nav>
      </header>

      {/* 居中白色卡片容器 */}
      <main className="flex flex-1 items-center justify-center px-10 pb-10">
        <div
          className="w-full max-w-[640px] overflow-hidden rounded-3xl bg-surface shadow-[0_2px_32px_rgba(0,0,0,0.07)]"
          style={{ height: 'calc(100dvh - 112px)' }}
        >
          {children}
        </div>
      </main>
    </div>
  )
}

import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'

/* Auth 区域 layout：液态玻璃卡片浮于背景 mesh 之上，与主 app 视觉统一 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      {/* 外层 relative 包裹器：让关闭按钮的 absolute 直接相对卡片边界定位，
          绕过 LiquidCard 内部 p-8 + overflow-hidden 把按钮推开/裁切的问题 */}
      <div className="relative w-full max-w-[430px]">
        <LiquidCard className="corner-smooth rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.10)]">
          {children}
        </LiquidCard>
        {/* 右上角关闭：返回 landing。样式对齐聊天页清除按钮 */}
        <Link
          href="/"
          aria-label="返回首页"
          title="返回首页"
          className="corner-smooth absolute top-3 right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/40 border border-border text-muted transition-colors duration-micro ease-soft hover:bg-white/55"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="6" y1="18" x2="18" y2="6" />
          </svg>
        </Link>
      </div>
    </div>
  )
}

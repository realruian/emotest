import { LiquidCard } from '@/components/ui/liquid-card'

/* Auth 区域 layout：液态玻璃卡片浮于背景 mesh 之上，与主 app 视觉统一 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <LiquidCard className="w-full max-w-sm rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.10)]">
        {children}
      </LiquidCard>
    </div>
  )
}

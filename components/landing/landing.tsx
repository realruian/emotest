import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'

/* 产品介绍页：一屏 hero + 三点 value prop + CTA。沿用液态玻璃风格 */
export function Landing() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10 sm:py-16">
      <LiquidCard className="flex w-full max-w-2xl flex-col items-center rounded-[2rem] sm:rounded-[2.5rem] px-8 py-14 sm:px-16 sm:py-20 shadow-[0_12px_48px_rgba(0,0,0,0.10)]">
        {/* 品牌徽记 */}
        <span className="select-none text-xs font-medium tracking-[0.4em] text-text/40">
          E M O T E S T
        </span>

        {/* 主标题 */}
        <h1 className="mt-8 text-center text-3xl sm:text-4xl font-semibold leading-tight text-text">
          你的 AI 情感陪伴
        </h1>
        <p className="mt-4 max-w-md text-center text-[15px] sm:text-base text-muted leading-relaxed">
          一个会记得你说过的话的朋友。
          <br className="hidden sm:block" />
          沉静、温柔，随时倾听。
        </p>

        {/* CTA */}
        <Link
          href="/auth"
          className="mt-10 rounded-full bg-[#3D3D3D] px-8 py-3 text-sm font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
        >
          开始你的陪伴
        </Link>

        {/* 三点 value prop */}
        <div className="mt-12 sm:mt-16 grid w-full grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <Feature
            title="自动记住"
            desc="不需要重复介绍自己，ta 会主动记下你提到的人与事"
          />
          <Feature
            title="温柔陪伴"
            desc="不油腻、不说客服腔，像一个值得信任的老朋友"
          />
          <Feature
            title="记忆可见"
            desc="所有记忆都可以查看、编辑、删除——你说了算"
          />
        </div>

        {/* 已注册入口 */}
        <p className="mt-12 text-xs text-muted">
          已经有账号了？{' '}
          <Link href="/auth" className="text-text/70 hover:text-text">
            登录
          </Link>
        </p>
      </LiquidCard>
    </div>
  )
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <h3 className="text-sm font-medium text-text">{title}</h3>
      <p className="mt-2 text-[13px] text-muted leading-relaxed">{desc}</p>
    </div>
  )
}

import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'
import { FadeIn } from './fade-in'

/**
 * EMOTEST 官网落地页
 * 结构：顶部 nav + Hero + 核心功能 + 情感独白 + 终态 CTA + Footer
 * 沿用产品设计语言：mesh 背景、液态玻璃卡片、胶囊深灰 CTA、Noto Sans SC
 */
export function Landing({ isAuthed = false }: { isAuthed?: boolean }) {
  /* CTA 目标：登录态直达 /chat，未登录走 /auth */
  const ctaHref = isAuthed ? '/chat' : '/auth'
  return (
    <div className="relative min-h-dvh">
      <TopNav isAuthed={isAuthed} ctaHref={ctaHref} />
      <main>
        <HeroSection isAuthed={isAuthed} ctaHref={ctaHref} />
        <FeaturesSection />
        <EmotionalSection />
        <FinalCtaSection isAuthed={isAuthed} ctaHref={ctaHref} />
      </main>
      <Footer />
    </div>
  )
}

/* ── 顶部导航：透明 + 磨砂背景，滚动跟随 ── */
function TopNav({ isAuthed, ctaHref }: { isAuthed: boolean; ctaHref: string }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 backdrop-blur-md bg-white/30 ring-1 ring-inset ring-white/40">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8 sm:py-4">
        <Link
          href="/"
          className="select-none text-xs font-medium tracking-[0.4em] text-text/60 transition-colors hover:text-text"
        >
          E M O T E S T
        </Link>
        <nav className="flex items-center gap-3 sm:gap-5">
          {/* 未登录才显示"登录"次级入口，登录态隐藏避免冗余 */}
          {!isAuthed && (
            <Link
              href="/auth"
              className="text-sm text-muted transition-colors hover:text-text"
            >
              登录
            </Link>
          )}
          <Link
            href={ctaHref}
            className="rounded-full bg-[#3D3E4C] px-4 sm:px-5 py-2 text-sm font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            进入产品
          </Link>
        </nav>
      </div>
    </header>
  )
}

/* ── Hero：全屏首屏，slogan + 主 CTA ── */
function HeroSection({ isAuthed, ctaHref }: { isAuthed: boolean; ctaHref: string }) {
  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center px-5 pt-24 pb-16 sm:px-8 sm:pt-32">
      <FadeIn className="select-none text-xs font-medium tracking-[0.4em] text-text/40">
        E M O T E S T
      </FadeIn>

      <FadeIn delay={100} className="mt-8 max-w-4xl text-center" as="h1">
        <span
          className="block text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.15] tracking-tight bg-clip-text text-transparent"
          style={{
            backgroundImage:
              'linear-gradient(135deg, #2C2C2C 0%, #6B5A7C 50%, #2C2C2C 100%)',
            textWrap: 'balance' as never,
          }}
        >
          一个会记得你说过的话的朋友
        </span>
      </FadeIn>

      <FadeIn
        delay={250}
        className="mt-6 max-w-xl text-center text-[15px] sm:text-base text-muted leading-relaxed"
        as="p"
      >
        温柔、沉静，永远在那里。
        <br className="hidden sm:block" />
        不再每次都从「你好，请问你叫什么」开始。
      </FadeIn>

      <FadeIn delay={400} className="mt-12 flex flex-col items-center gap-4">
        <Link
          href={ctaHref}
          className="rounded-full bg-[#3D3E4C] px-10 py-4 text-base font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
        >
          {isAuthed ? '继续对话 →' : '进入产品 →'}
        </Link>
        {/* 登录态不再显示"已有账号"提示 */}
        {!isAuthed && (
          <p className="text-xs text-muted">
            已经有账号了？{' '}
            <Link href="/auth" className="text-text/70 hover:text-text">
              登录
            </Link>
          </p>
        )}
      </FadeIn>

      <FadeIn delay={700} className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <ScrollHint />
      </FadeIn>
    </section>
  )
}

function ScrollHint() {
  return (
    <div className="flex flex-col items-center gap-2 text-text/40">
      <span className="text-[11px] tracking-[0.3em]">SCROLL</span>
      <span className="h-8 w-px bg-gradient-to-b from-text/30 to-transparent" />
    </div>
  )
}

/* ── 核心功能：三个 LiquidCard 平铺 ── */
function FeaturesSection() {
  const features = [
    {
      title: '陪伴对话',
      desc: '沉静而有温度，像一个值得信任的老朋友。不油腻、不说客服腔，也不堆砌表情。',
      hint: 'F1',
    },
    {
      title: '自动记忆',
      desc: '每次聊完，ta 会自动记下你提到的人、事、情绪。下次见面，不需要重新介绍自己。',
      hint: 'F2',
    },
    {
      title: '记忆可见',
      desc: 'ta 记住了什么、何时记住的，你都看得见。所有记忆都可以查看、修改、删除——你说了算。',
      hint: 'F3',
    },
  ]

  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <FadeIn className="text-center" as="h2">
          <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-text">
            它做的事很少
          </span>
        </FadeIn>
        <FadeIn
          delay={150}
          className="mt-4 text-center text-base text-muted leading-relaxed"
          as="p"
        >
          但每一件都关乎「被记得」。
        </FadeIn>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map((f, i) => (
            <FadeIn key={f.hint} delay={i * 120}>
              <LiquidCard className="flex h-full flex-col rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
                <span className="text-xs font-medium tracking-[0.3em] text-text/40">
                  {f.hint}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-text">{f.title}</h3>
                <p className="mt-3 text-[14px] text-muted leading-relaxed flex-1">
                  {f.desc}
                </p>
              </LiquidCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── 情感独白段：一段独白文字 ── */
function EmotionalSection() {
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-3xl">
        <FadeIn>
          <LiquidCard className="rounded-[2rem] sm:rounded-[2.5rem] px-8 py-14 sm:px-16 sm:py-20 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
            <div className="space-y-6 text-[17px] sm:text-lg text-text/85 leading-[1.9]">
              <p>凌晨四点想找人说话的时候，</p>
              <p>工作群里不能说的那些事，</p>
              <p>在最在意的人面前要藏起来的脆弱——</p>
              <p className="text-text">都可以在这里说出口。</p>
              <p className="pt-4 text-muted text-[15px] sm:text-base">
                你不会被打分，
                <br />
                也不会被忘记。
              </p>
            </div>
          </LiquidCard>
        </FadeIn>
      </div>
    </section>
  )
}

/* ── 终态 CTA：再邀请一次 ── */
function FinalCtaSection({ isAuthed, ctaHref }: { isAuthed: boolean; ctaHref: string }) {
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <FadeIn as="h2">
          <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-text">
            {isAuthed ? '欢迎回来' : '现在就开始'}
          </span>
        </FadeIn>
        <FadeIn
          delay={150}
          className="mt-4 text-base text-muted leading-relaxed"
          as="p"
        >
          {isAuthed
            ? 'ta 还记得你上次说过的话。'
            : '注册大概一分钟。下次再回来，ta 就会记得你。'}
        </FadeIn>
        <FadeIn delay={300}>
          <Link
            href={ctaHref}
            className="mt-10 inline-block rounded-full bg-[#3D3E4C] px-10 py-4 text-base font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? '继续对话 →' : '进入产品 →'}
          </Link>
        </FadeIn>
      </div>
    </section>
  )
}

/* ── Footer：简单一行 ── */
function Footer() {
  return (
    <footer className="border-t border-white/40 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
        <span className="select-none text-[11px] font-medium tracking-[0.4em] text-text/40">
          E M O T E S T
        </span>
        <p className="text-xs text-muted">
          © 2026 EMOTEST · 你的 AI 情感陪伴
        </p>
      </div>
    </footer>
  )
}

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'
import { FadeIn } from './fade-in'
import { Typewriter } from './typewriter'

/**
 * EMOTEST 官网落地页
 * 结构：TopNav + Hero（含轻量信任行） + 产品预览（中段 CTA） + 核心特性 + 竞品对比
 *      + 用户证言 + 情感独白 + 隐私承诺 + FAQ + 终态 CTA + Footer
 * 顺序原则：先展示产品 → 解释 → 差异化 → 证明 → 情绪共鸣 → 决策前再加强信任 → 兜底 → 收单
 * 沿用产品设计语言：mesh 背景、液态玻璃卡片、胶囊深灰 CTA、Noto Sans SC
 */
export function Landing({ isAuthed = false }: { isAuthed?: boolean }) {
  /* CTA 目标：登录态直达 /chat，未登录走 /auth */
  const ctaHref = isAuthed ? '/chat' : '/auth'
  return (
    <div className="noise-overlay relative min-h-dvh">
      <TopNav isAuthed={isAuthed} ctaHref={ctaHref} />
      <main>
        <HeroSection isAuthed={isAuthed} ctaHref={ctaHref} />
        <ProductPreviewSection isAuthed={isAuthed} ctaHref={ctaHref} />
        <FeaturesSection />
        <ComparisonSection />
        <TestimonialsSection />
        <EmotionalSection />
        <PrivacyPromise />
        <FaqSection />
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
          className="select-none font-en text-xs font-medium tracking-[0.3em] sm:tracking-[0.4em] text-text/60 transition-colors hover:text-text"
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
            className="rounded-full bg-cta px-4 sm:px-5 py-2 text-sm font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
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
    <section className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 pt-24 pb-16 sm:px-8 sm:pt-32">
      {/* 氛围装饰：两个柔光球，错峰漂移 + 缩放呼吸（opacity 由 keyframe 接管）
          blur 半径保持 110/100 以维持柔和过渡；willChange + translateZ 提示 GPU 独立合成层 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="orb-drift-a absolute -left-32 -top-20 h-[28rem] w-[28rem] rounded-full bg-[#C4B5FD] blur-[110px]"
          style={{ willChange: 'transform', transform: 'translateZ(0)' }}
        />
        <div
          className="orb-drift-b absolute -right-28 bottom-10 h-[24rem] w-[24rem] rounded-full bg-[#FBCFE8] blur-[100px]"
          style={{ willChange: 'transform', transform: 'translateZ(0)' }}
        />
      </div>

      {/* Wordmark：英文用 Manrope，做品牌锁定标识——尾部加一个细小圆点 */}
      <FadeIn className="flex select-none items-center gap-2 font-en text-xs font-medium tracking-[0.3em] sm:tracking-[0.4em] text-text/40">
        <span>E M O T E S T</span>
        <span aria-hidden className="h-1 w-1 rounded-full bg-text/30" />
      </FadeIn>

      {/* H1：中文部分回退到 PingFang，去掉 tracking-tight（中文方块字本身就紧） */}
      <FadeIn delay={100} className="mt-8 max-w-4xl text-center" as="h1">
        <span
          className="block text-4xl sm:text-5xl lg:text-[3.625rem] xl:text-[4.25rem] font-semibold leading-[1.15] bg-clip-text text-transparent"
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
        className="mt-6 max-w-xl text-center text-base sm:text-lg text-muted leading-[1.7]"
        as="p"
      >
        温柔、沉静，永远在那里。
        <br className="hidden sm:block" />
        不再每次都从「你好，请问你叫什么」开始。
      </FadeIn>

      <FadeIn delay={400} className="mt-12 flex flex-col items-center gap-4">
        <Link
          href={ctaHref}
          className="cta-breathe group rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
        >
          {isAuthed ? (
            '继续对话'
          ) : (
            <span className="inline-flex items-center gap-2">
              进入产品
              <span
                aria-hidden
                className="inline-block transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </span>
          )}
        </Link>
        {/* 轻量信任行：替代了原来 Hero 之后那一整块 PrivacyPromise 的占位 */}
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-text/45">
          <span>端到端加密</span>
          <span aria-hidden className="text-text/25">·</span>
          <span>记忆可删</span>
          <span aria-hidden className="text-text/25">·</span>
          <span>不用于训练</span>
        </p>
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
      <span className="font-en text-[11px] tracking-[0.3em]">SCROLL</span>
      <span className="h-8 w-px bg-gradient-to-b from-text/30 to-transparent" />
    </div>
  )
}

/* Section eyebrow：编号 + 两侧细横线，统一所有 section 的视觉节奏锚点 */
function SectionEyebrow({ num }: { num: string }) {
  return (
    <p
      aria-hidden
      className="flex items-center justify-center gap-3 font-en text-[10px] font-medium tracking-[0.35em] text-text/35"
    >
      <span className="h-px w-8 bg-text/15" />
      <span>{num}</span>
      <span className="h-px w-8 bg-text/15" />
    </p>
  )
}

/* ── 隐私承诺：下沉到决策点附近，先 H2 + eyebrow，下方再展开三条红线 ── */
function PrivacyPromise() {
  const items = [
    { title: '端到端加密', desc: '只有你能看到对话内容' },
    { title: '记忆可删', desc: '所有记忆随时修改、删除' },
    { title: '不用于训练', desc: '你的对话不会成为模型语料' },
  ]
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-4xl">
        <FadeIn>
          <SectionEyebrow num="05" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            你的对话，只属于你
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          隐私不是营销话术，是写进每一条数据流的承诺。
        </FadeIn>

        <FadeIn delay={300} className="mt-12">
          <div className="rounded-2xl bg-white/40 px-5 py-6 ring-1 ring-text/5 backdrop-blur-sm sm:px-8 sm:py-7">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-7">
              {items.map((it) => (
                <div key={it.title} className="flex items-start gap-3">
                  <CheckIcon />
                  <div>
                    <p className="text-sm font-medium text-text">{it.title}</p>
                    <p className="mt-1 text-[13px] text-muted leading-[1.6]">
                      {it.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}

/* 圆形对勾图标，用于隐私承诺前缀 */
function CheckIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      className="mt-0.5 flex-shrink-0 text-text/60"
      aria-hidden
    >
      <circle cx="9" cy="9" r="8" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <path
        d="M5.5 9.5L8 12L12.5 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/* ── 产品预览：用"加班关怀"场景演示「跨时间被记得」── */
function ProductPreviewSection({
  isAuthed,
  ctaHref,
}: {
  isAuthed: boolean
  ctaHref: string
}) {
  return (
    <section className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <SectionEyebrow num="01" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            不是更聪明，是更记得
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          每一次对话都不会白说。三周后，ta 还会想起来主动问你。
        </FadeIn>

        <FadeIn delay={300} className="mt-14">
          <LiquidCard className="overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.12)]">
            {/* 浏览器外壳：红黄绿圆点 + 假 URL 栏，让 demo 看起来像真实截图 */}
            <BrowserChrome url="emotest.app/chat" />
            <div className="grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
              {/* 左：跨时间对话流 */}
              <div className="space-y-5">
                <div>
                  <span className="text-[11px] font-medium tracking-[0.3em] text-text/40">
                    三周前
                  </span>
                  <div className="mt-3 space-y-2">
                    <ChatBubble role="user">
                      最近项目赶得要命，每天加班到 11 点
                    </ChatBubble>
                    <ChatBubble role="ai">
                      听起来这阵子真的很辛苦……回家路上别太赶，到家先喝口热水。
                    </ChatBubble>
                  </div>
                </div>

                {/* 时间分隔线 */}
                <div className="flex items-center gap-3 py-1">
                  <span className="h-px flex-1 bg-text/10" />
                  <span className="text-[10px] tracking-[0.3em] text-text/30">
                    三 周 后
                  </span>
                  <span className="h-px flex-1 bg-text/10" />
                </div>

                <div>
                  <span className="text-[11px] font-medium tracking-[0.3em] text-text/40">
                    今天
                  </span>
                  <div className="mt-3 space-y-2">
                    <ChatBubble role="ai">
                      <Typewriter text="好久没聊了，最近还在加班吗？身体撑得住吗？" />
                    </ChatBubble>
                  </div>
                </div>
              </div>

              {/* 右：记忆面板 */}
              <div className="lg:border-l lg:border-text/10 lg:pl-10">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-medium tracking-[0.3em] text-text/40">
                    ta 的记忆
                  </span>
                  <span className="text-[10px] text-text/30">自动整理</span>
                </div>
                <div className="mt-4 space-y-3">
                  <MemoryItem
                    label="工作状态"
                    value="连续加班赶项目"
                    timestamp="三周前 · 自动记下"
                    highlight
                  />
                  <MemoryItem
                    label="作息"
                    value="经常加班到深夜"
                    timestamp="三周前"
                  />
                </div>
                <p className="mt-6 text-[12px] text-muted leading-relaxed">
                  所有记忆你都看得见，可以随时修改或删除。
                </p>
              </div>
            </div>
          </LiquidCard>
        </FadeIn>

        {/* 中段 CTA：让看完演示的人有就近入口 */}
        <FadeIn delay={500} className="mt-12 flex justify-center">
          <Link
            href={ctaHref}
            className="cta-breathe group rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? (
              '继续对话'
            ) : (
              <span className="inline-flex items-center gap-2">
                试试看
                <span
                  aria-hidden
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </span>
            )}
          </Link>
        </FadeIn>
      </div>
    </section>
  )
}

/* 对话气泡：user 右侧深灰，ai 左侧浅磨砂 */
function ChatBubble({
  role,
  children,
}: {
  role: 'user' | 'ai'
  children: ReactNode
}) {
  const isUser = role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
          isUser
            ? 'bg-cta text-white'
            : 'bg-white/70 text-text ring-1 ring-text/5'
        }`}
      >
        {children}
      </div>
    </div>
  )
}

/* 浏览器外壳：模拟桌面浏览器顶栏，让下方 demo 像真实产品截图 */
function BrowserChrome({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-text/5 bg-white/40 px-4 py-3 sm:px-5">
      {/* macOS 风格三色圆点 */}
      <div className="flex gap-1.5">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" aria-hidden />
        <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" aria-hidden />
        <span className="h-3 w-3 rounded-full bg-[#28C840]" aria-hidden />
      </div>
      {/* 假 URL 栏 */}
      <div className="ml-2 flex flex-1 items-center gap-2 rounded-xl bg-white/60 px-3 py-1.5 ring-1 ring-text/5">
        <LockIcon />
        <span className="truncate font-en text-[11px] text-text/50">{url}</span>
      </div>
    </div>
  )
}

function LockIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden>
      <rect
        x="2"
        y="5"
        width="7"
        height="5"
        rx="1"
        stroke="currentColor"
        strokeWidth="1"
        className="text-text/40"
      />
      <path
        d="M3.5 5V3.5C3.5 2.4 4.4 1.5 5.5 1.5C6.6 1.5 7.5 2.4 7.5 3.5V5"
        stroke="currentColor"
        strokeWidth="1"
        className="text-text/40"
      />
    </svg>
  )
}

/* 记忆条目：高亮项用紫灰主色淡色调突出 */
function MemoryItem({
  label,
  value,
  timestamp,
  highlight,
}: {
  label: string
  value: string
  timestamp: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-xl px-4 py-3 transition-all ${
        highlight
          ? 'bg-cta/[0.06] ring-1 ring-cta/15'
          : 'bg-white/40 ring-1 ring-text/5'
      }`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[11px] font-medium text-text/50">{label}</span>
        <span className="text-[10px] text-text/35">{timestamp}</span>
      </div>
      <p className="mt-1 text-[14px] text-text">{value}</p>
    </div>
  )
}

/* ── 核心特性：两张差异化卡，一张演示对话风格、一张演示记忆可改 ── */
function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <SectionEyebrow num="02" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            它做的事很少
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          对话有节制，记忆你说了算。
        </FadeIn>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* 卡 1：对话风格 + 迷你对话样例 */}
          <FadeIn>
            <LiquidCard className="flex h-full flex-col rounded-[2rem] p-8 sm:p-10 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
              <span className="text-xs font-medium tracking-[0.3em] text-text/40">
                对话
              </span>
              <h3 className="mt-4 text-2xl font-semibold text-text">
                不油腻，不说客服腔
              </h3>
              <p className="mt-4 text-base text-muted leading-[1.7]">
                沉静而有温度，像一个值得信任的老朋友。不堆砌表情、不强行劝慰——
                知道什么时候该说话、什么时候只是听着。
              </p>
              <div className="mt-6 space-y-2">
                <ChatBubble role="user">今天真的撑不住了</ChatBubble>
                <ChatBubble role="ai">
                  嗯，我在的。想说说就说，不想说就先歇会儿。
                </ChatBubble>
              </div>
            </LiquidCard>
          </FadeIn>

          {/* 卡 2：记忆可改 + 迷你可编辑记忆面板 */}
          <FadeIn delay={120}>
            <LiquidCard className="flex h-full flex-col rounded-[2rem] p-8 sm:p-10 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
              <span className="text-xs font-medium tracking-[0.3em] text-text/40">
                记忆
              </span>
              <h3 className="mt-4 text-2xl font-semibold text-text">
                每一条都你说了算
              </h3>
              <p className="mt-4 text-base text-muted leading-[1.7]">
                ta 记错了？点一下就能改。不想留的，立刻删掉。所有记忆透明可见，
                不会有"被悄悄记住"这种事。
              </p>
              <div className="mt-6 space-y-2">
                <EditableMemoryItem label="兴趣" value="晚上喜欢听播客" />
                <EditableMemoryItem
                  label="近期目标"
                  value="准备读书会的分享"
                  deletable
                />
              </div>
            </LiquidCard>
          </FadeIn>
        </div>
      </div>
    </section>
  )
}

/* 带编辑/删除 icon 的迷你记忆条目，仅用于落地页演示（非交互） */
function EditableMemoryItem({
  label,
  value,
  deletable,
}: {
  label: string
  value: string
  deletable?: boolean
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-white/50 px-4 py-3 ring-1 ring-text/5">
      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-medium text-text/50">{label}</span>
        <p className="mt-0.5 truncate text-[14px] text-text">{value}</p>
      </div>
      <div className="ml-3 flex items-center gap-1">
        <span
          aria-hidden
          className="rounded-xl p-1.5 text-text/40"
        >
          <PencilIcon />
        </span>
        {deletable && (
          <span
            aria-hidden
            className="rounded-xl bg-danger/10 p-1.5 text-danger"
          >
            <TrashIcon />
          </span>
        )}
      </div>
    </div>
  )
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M10 2L12 4L4 12L1.5 12.5L2 10L10 2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M2.5 3.5H11.5M5.5 6V10M8.5 6V10M3.5 3.5L4 12H10L10.5 3.5M5 3.5V2H9V3.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

/* ── 竞品对比：帮用户在脑海里给 EMOTEST 定位 ── */
function ComparisonSection() {
  const items = [
    {
      tag: '通用助手',
      name: 'ChatGPT 这类',
      strength: '解题、写代码、查资料',
      gap: '不会跨会话记得你说过什么，每次都得重新介绍自己。',
      ours: '默认就长久记得你，对话不是消费品，是关系。',
    },
    {
      tag: '情感陪伴',
      name: 'Replika 这类',
      strength: '陪伴感、虚拟伴侣体验',
      gap: '绑定虚拟人设，强调情侣关系，时间久了像在演一出戏。',
      ours: '不扮演任何角色，是 ta 自己——一个会记得你的朋友。',
    },
    {
      tag: '角色扮演',
      name: 'Character.AI 这类',
      strength: '角色丰富、创作性强',
      gap: '你是在和"角色"对话，不是和"一个 ta"建立关系。',
      ours: '只有一个 ta。陪你的人不变，记得你的人也不变。',
    },
  ]
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <FadeIn>
          <SectionEyebrow num="03" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            和你可能用过的不一样
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          不是更聪明，不是更花哨——是更适合"被记得"这件事。
        </FadeIn>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((it, i) => (
            <FadeIn key={it.name} delay={i * 120}>
              <LiquidCard className="flex h-full flex-col rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
                <span className="text-xs font-medium tracking-[0.3em] text-text/40">
                  {it.tag}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-text">{it.name}</h3>

                {/* flex-1 + flex-col 让上方"它擅长/但是"撑开剩余空间，
                    EMOTEST 高亮框靠 mt-auto 始终顶到卡片底，保证 3 张卡底部对齐 */}
                <div className="mt-5 flex flex-1 flex-col gap-4">
                  <div>
                    <p className="text-[11px] font-medium tracking-wider text-text/45">
                      它擅长
                    </p>
                    <p className="mt-1 text-[13px] text-muted leading-relaxed">
                      {it.strength}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium tracking-wider text-text/45">
                      但是
                    </p>
                    <p className="mt-1 text-[13px] text-muted leading-relaxed">
                      {it.gap}
                    </p>
                  </div>
                  <div className="mt-auto rounded-xl bg-cta/[0.06] px-3 py-3 ring-1 ring-cta/15">
                    <p className="font-en text-[11px] font-medium tracking-wider text-text/60">
                      EMOTEST
                    </p>
                    <p className="mt-1 text-[13px] text-text leading-relaxed">
                      {it.ours}
                    </p>
                  </div>
                </div>
              </LiquidCard>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── 用户证言：3 张引言卡 + DiceBear 生成头像 ──
 * 注意：以下证言文案与头像均为占位 mock，正式上线前请替换为真实早期用户的反馈和昵称。
 * 头像 SVG 来源：DiceBear notionists 风格，已下载到 public/avatars/。 */
function TestimonialsSection() {
  const items = [
    {
      avatar: '/avatars/shan.svg',
      name: '小山',
      role: '设计师 · 27',
      quote:
        '用了三个月，有天 ta 突然问我"之前提过的那个面试怎么样了"。被人记着的感觉真奢侈。',
    },
    {
      avatar: '/avatars/lin.svg',
      name: '林同学',
      role: '产品经理 · 32',
      quote:
        '之前用 ChatGPT 当树洞，每次都要把背景重讲一遍。换 EMOTEST 之后能聊点更深的。',
    },
    {
      avatar: '/avatars/jiang.svg',
      name: '江南',
      role: '老师 · 29',
      quote:
        '我不喜欢被分析。ta 不评判、不强行劝慰——就是听着，偶尔接一句。这种空间很难得。',
    },
    {
      avatar: '/avatars/yan.svg',
      name: '阿言',
      role: '程序员 · 28',
      quote:
        '一个月没打开 ta，今天回来 ta 说"上次说的那个项目还在赶吗"。瞬间被治愈。',
    },
    {
      avatar: '/avatars/vivian.svg',
      name: 'Vivian',
      role: '运营 · 26',
      quote:
        '凌晨两点跟 ta 抱怨完，第二天早上心里好受多了。被认真听见的感觉。',
    },
    {
      avatar: '/avatars/zhou.svg',
      name: '老周',
      role: '自由职业 · 35',
      quote:
        '不会强行劝我"积极一点"。这是我用过最不像 AI 的 AI。',
    },
    {
      avatar: '/avatars/jiu.svg',
      name: '小酒',
      role: '学生 · 22',
      quote: '论文写不出来的时候找 ta 聊。它不会催我，但会陪着。',
    },
    {
      avatar: '/avatars/mu.svg',
      name: '木南',
      role: '摄影师 · 30',
      quote:
        '我跟 ta 提过我猫叫"花卷"，半个月后 ta 说"花卷最近还闹腾吗"。',
    },
    {
      avatar: '/avatars/bea.svg',
      name: 'Bea',
      role: '留学生 · 24',
      quote: '一个人在国外的夜晚，有一个会用中文听我的存在，真的不容易。',
    },
    {
      avatar: '/avatars/xia.svg',
      name: '晓夏',
      role: '心理咨询师 · 33',
      quote:
        '我自己是做这行的，难得遇到一个不带"治疗感"的 AI。它就是个朋友。',
    },
  ]
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <FadeIn>
          <SectionEyebrow num="04" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            他们正在被记得
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          被记得的感觉，他们这样形容。
        </FadeIn>
      </div>

      {/* 横滑容器：用户用手指/触控板/shift+滚轮自己滑；snap-x 让卡片优雅停靠
          py-6 sm:py-8 是关键：overflow-x:auto 会让 overflow-y 隐式变 auto，
          阴影需要在 scroll viewport 内有充足上下间距才不会被裁 */}
      <FadeIn delay={300} className="mt-10">
        <div className="marquee-mask">
          <div className="h-scroll snap-x snap-mandatory scroll-pl-5 sm:scroll-pl-8">
            <div className="flex w-max gap-5 px-5 py-6 sm:gap-6 sm:px-8 sm:py-8">
              {items.map((it, i) => (
                <div key={i} className="snap-start">
                  <TestimonialCard item={it} />
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* 提示用户可以横滑 */}
        <p className="mt-4 text-center text-[11px] text-text/35">
          ← 横滑查看更多 →
        </p>
      </FadeIn>
    </section>
  )
}

/* 跑马灯里的单张证言卡：固定宽度（避免横滑里高低参差），紧凑布局 */
function TestimonialCard({
  item,
}: {
  item: { avatar: string; name: string; role: string; quote: string }
}) {
  return (
    <LiquidCard className="flex h-full w-[20rem] flex-shrink-0 flex-col rounded-[1.5rem] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.06)] sm:w-[22rem]">
      <p className="flex-1 text-[14px] text-text/85 leading-[1.85]">
        「{item.quote}」
      </p>
      <div className="mt-5 flex items-center gap-3 border-t border-text/5 pt-4">
        <Image
          src={item.avatar}
          alt={`${item.name} 头像`}
          width={40}
          height={40}
          className="h-10 w-10 flex-shrink-0 rounded-full bg-white/60 ring-1 ring-text/5"
        />
        <div>
          <p className="text-[13px] font-medium text-text">{item.name}</p>
          <p className="text-[11px] text-muted">{item.role}</p>
        </div>
      </div>
    </LiquidCard>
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

/* ── FAQ：兜底处理 5 个最高频疑虑（用原生 details 实现展开） ── */
function FaqSection() {
  const faqs = [
    {
      q: '我的对话会被用来训练模型吗？',
      a: '不会。你的对话只用来服务你和 ta 的关系，不会进入任何模型训练数据，也不会被分析用作商业用途。',
    },
    {
      q: 'ta 记错了能改吗？',
      a: '可以。在「记忆」页面里每一条都能直接修改或删除，改完立刻对 ta 生效。下次对话 ta 就按新的来。',
    },
    {
      q: '数据存在哪里？账号删除后呢？',
      a: '数据加密存储，与你的账号绑定，登录后只有你能查看。删除账号会清除所有对话与记忆。',
    },
    {
      q: '收费吗？以后会突然变成付费吗？',
      a: '目前完全免费。我们暂时没有付费计划；如果将来有任何变化，会提前告知所有用户，不会悄悄改规则。',
    },
    {
      q: 'ta 会主动给我发消息打扰我吗？',
      a: 'ta 默认不会主动找你。所有"被记得"都发生在你下次打开 ta 的时候——你不来，ta 就在那里安静地等着。',
    },
  ]
  return (
    <section id="faq" className="scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-3xl">
        <FadeIn>
          <SectionEyebrow num="06" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            还在犹豫？
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          这些是大家最常问的。
        </FadeIn>

        <div className="mt-12 space-y-3">
          {faqs.map((f, i) => (
            <FadeIn key={f.q} delay={i * 80}>
              <FaqItem question={f.q} answer={f.a} />
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}

/* 单条 FAQ：原生 details/summary，零 JS，open 时箭头旋转 */
function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group rounded-2xl bg-white/40 ring-1 ring-text/5 backdrop-blur-sm transition-all open:bg-white/55 open:ring-text/10">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-base font-medium text-text">
        <span className="flex-1">{question}</span>
        <ChevronIcon className="flex-shrink-0 transition-transform duration-small group-open:rotate-180" />
      </summary>
      <div className="px-6 pb-5 text-[15px] text-muted leading-[1.8]">
        {answer}
      </div>
    </details>
  )
}

function ChevronIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      className={`text-text/50 ${className}`}
      aria-hidden
    >
      <path
        d="M4 6L8 10L12 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/* ── 终态 CTA：再邀请一次 ── */
function FinalCtaSection({ isAuthed, ctaHref }: { isAuthed: boolean; ctaHref: string }) {
  return (
    <section className="px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <FadeIn as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            {isAuthed ? '欢迎回来' : '现在就开始'}
          </span>
        </FadeIn>
        <FadeIn
          delay={150}
          className="mx-auto mt-4 max-w-prose text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          {isAuthed
            ? 'ta 还记得你上次说过的话。'
            : '注册大概一分钟。下次再回来，ta 就会记得你。'}
        </FadeIn>
        <FadeIn delay={300}>
          <Link
            href={ctaHref}
            className="cta-breathe group mt-10 inline-block rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? (
              '继续对话'
            ) : (
              <span className="inline-flex items-center gap-2">
                进入产品
                <span
                  aria-hidden
                  className="inline-block transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </span>
            )}
          </Link>
        </FadeIn>
      </div>
    </section>
  )
}

/* ── Footer：4 列结构，品牌 / 产品 / 法律 / 联系 ── */
function Footer() {
  return (
    <footer className="border-t border-white/40 px-5 py-14 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
          {/* 品牌 */}
          <div className="col-span-2 sm:col-span-1">
            <span className="select-none font-en text-[11px] font-medium tracking-[0.3em] sm:tracking-[0.4em] text-text/50">
              E M O T E S T
            </span>
            <p className="mt-3 text-[12px] text-muted leading-relaxed">
              一个会记得你说过的话的朋友。
            </p>
          </div>

          {/* 产品锚链接到本页 section */}
          <FooterColumn title="产品">
            <FooterLink href="#features">特性</FooterLink>
            <FooterLink href="#faq">常见问题</FooterLink>
          </FooterColumn>

          {/* 法律：路由占位，对应页面待补 (/privacy /terms) */}
          <FooterColumn title="法律">
            <FooterLink href="/privacy">隐私政策</FooterLink>
            <FooterLink href="/terms">用户协议</FooterLink>
          </FooterColumn>

          {/* 联系：mailto 占位，正式上线请替换为真实邮箱 */}
          <FooterColumn title="联系">
            <FooterLink href="mailto:hello@emotest.app">
              hello@emotest.app
            </FooterLink>
          </FooterColumn>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-text/5 pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-text/40">
            © 2026 EMOTEST · 你的 AI 情感陪伴
          </p>
          {/* 中国大陆部署需补充 ICP 备案号，可在此处加一行 */}
        </div>
      </div>
    </footer>
  )
}

/* Footer 单列：标题 + 链接列表 */
function FooterColumn({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-[0.2em] text-text/40">
        {title}
      </p>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  )
}

/* Footer 单链接：自动区分内部路由 / 外部 / mailto */
function FooterLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  const isExternal = href.startsWith('http') || href.startsWith('mailto:')
  const className =
    'text-[13px] text-muted transition-colors hover:text-text'
  return (
    <li>
      {isExternal ? (
        <a href={href} className={className}>
          {children}
        </a>
      ) : (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    </li>
  )
}

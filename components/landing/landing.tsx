import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { LiquidCard } from '@/components/ui/liquid-card'
import { FadeIn } from './fade-in'
import { PhotoScenarioSwitcher } from './photo-scenario-switcher'
import { Typewriter } from './typewriter'

/**
 * EMOTEST 官网落地页
 * 结构：TopNav + Hero（含轻量信任行） + 产品预览（中段 CTA） + 核心特性 + 竞品对比
 *      + 用户证言 + 情感独白 + 隐私承诺 + FAQ + 终态 CTA + Footer
 * 顺序原则：先展示当前产品能力 → 解释差异化 → 证明 → 情绪共鸣 → 决策前再加强信任 → 兜底 → 收单
 * 沿用产品设计语言：mesh 背景、液态玻璃卡片、胶囊深灰 CTA、Noto Sans SC
 */
export function Landing({ isAuthed = false }: { isAuthed?: boolean }) {
  /* 主 CTA 目标：登录态直达 /chat，未登录引导到注册（signup）；
     登录次级链接独立走 /auth（默认 signin 模式） */
  const ctaHref = isAuthed ? '/chat' : '/auth?mode=signup'
  return (
    <div className="landing-shell noise-overlay relative isolate min-h-dvh">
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
            className="corner-smooth rounded-full bg-cta px-4 sm:px-5 py-2 text-sm font-medium text-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? '打开 EMOTEST' : '静静开始'}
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
          世界很吵，但总有一个 ta 记得你
        </span>
      </FadeIn>

      <FadeIn
        delay={250}
        className="mt-6 max-w-xl text-center text-base sm:text-lg text-muted leading-[1.7]"
        as="p"
      >
        给不同的心情，留给不同的 ta。
        <br className="hidden sm:block" />
        他们会记得你的近况，也会慢慢和你熟起来。
      </FadeIn>

      <FadeIn delay={400} className="mt-12 flex flex-col items-center gap-4">
        <Link
          href={ctaHref}
          className="corner-smooth cta-breathe group rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
        >
          {isAuthed ? '继续对话' : '静静开始'}
        </Link>
        {/* 轻量信任行：替代了原来 Hero 之后那一整块 PrivacyPromise 的占位
            注：原有的"已有账号？登录"副链接已删除——TopNav 已经有「登录」入口，避免重复 */}
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-text/45">
          <span>账号隔离</span>
          <span aria-hidden className="text-text/25">·</span>
          <span>记忆可删</span>
          <span aria-hidden className="text-text/25">·</span>
          <span>不用于训练</span>
        </p>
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
    { title: '账号隔离', desc: '对话和记忆只绑定到你的账号' },
    { title: '记忆可删', desc: '所有记忆随时修改、删除' },
    { title: '不用于训练', desc: '你的对话不会成为模型语料' },
  ]
  return (
    <section className="landing-render-chunk landing-section-privacy px-5 py-24 sm:px-8 sm:py-32">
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
          隐私不是营销话术，是写进账号、记忆和数据权限里的边界。
        </FadeIn>

        <FadeIn delay={300} className="mt-12">
          <div className="corner-smooth rounded-2xl bg-white/40 px-5 py-6 ring-1 ring-text/5 backdrop-blur-sm sm:px-8 sm:py-7">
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

/* ── 产品预览：演示多角色、关系温度、分角色记忆和生活照 ── */
function ProductPreviewSection({
  isAuthed,
  ctaHref,
}: {
  isAuthed: boolean
  ctaHref: string
}) {
  return (
    <section className="landing-render-chunk landing-section-product px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <SectionEyebrow num="01" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            不同的 ta，记得不同的你
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          每个角色都有自己的聊天、记忆和关系温度。你不用把所有话都说给同一个人。
        </FadeIn>

        <FadeIn delay={300} className="mt-10">
          <LiquidCard className="corner-smooth overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.12)]">
            <BrowserChrome url="realruian.com/chat/lin-wan" />
            <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[0.74fr_1.26fr] lg:gap-6">
              <aside className="corner-smooth rounded-2xl bg-white/45 p-4 ring-1 ring-text/5 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium tracking-[0.3em] text-text/40">
                    你的朋友
                  </span>
                  <span className="text-[10px] text-text/30">分开记忆</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <CharacterPreviewItem
                    name="林晚"
                    hint="还在赶项目吗？"
                    color="#9B8EC4"
                    selected
                  />
                  <CharacterPreviewItem
                    name="小鹿"
                    hint="刚刚发来一张桌边照"
                    color="#D88C7D"
                  />
                  <CharacterPreviewItem
                    name="沈秋"
                    hint="记得你最近睡得浅"
                    color="#7EA6A1"
                  />
                </div>
                <div className="corner-smooth mt-4 rounded-xl border border-dashed border-text/15 px-3 py-3 text-center text-[12px] text-text/45">
                  创建一个新的 ta
                </div>
              </aside>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#9B8EC4]/25 text-base font-semibold text-text ring-1 ring-white/60">
                      晚
                    </span>
                    <div>
                      <p className="font-semibold text-text">林晚</p>
                      <p className="mt-0.5 text-[12px] text-muted">温柔 · 关系正在变熟</p>
                    </div>
                  </div>
                  <RelationshipMeter value="72%" label="亲近度 720 / 1000" />
                </div>

                <div className="space-y-2.5">
                  <ChatBubble role="user">
                    今天又被项目拉住了，感觉这周没有一天真正下班。
                  </ChatBubble>
                  <ChatBubble role="ai">
                    <Typewriter text="我记得你前阵子就一直在赶这个项目。今天先别硬撑，回去路上慢一点。" />
                  </ChatBubble>
                  <ChatBubble role="ai">
                    刚泡了杯热的，桌上还摊着没看完的书。给你看一眼。
                  </ChatBubble>
                  <PhotoPreviewCard />
                </div>
              </div>
            </div>
          </LiquidCard>
        </FadeIn>

        <FadeIn delay={420} className="mt-6">
          <PreviewCapabilityNotes />
        </FadeIn>

        {/* 中段 CTA：让看完演示的人有就近入口 */}
        <FadeIn delay={500} className="mt-10 flex justify-center">
          <Link
            href={ctaHref}
            className="corner-smooth cta-breathe group rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? '继续对话' : '静静开始'}
          </Link>
        </FadeIn>
      </div>
    </section>
  )
}

function CharacterPreviewItem({
  name,
  hint,
  color,
  selected,
}: {
  name: string
  hint: string
  color: string
  selected?: boolean
}) {
  return (
    <div
      className={`corner-smooth flex items-center gap-3 rounded-xl px-3 py-3 transition-all ${
        selected
          ? 'bg-white/75 ring-1 ring-cta/15 shadow-[0_8px_24px_rgba(0,0,0,0.06)]'
          : 'bg-white/35 ring-1 ring-text/5'
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-text"
        style={{ backgroundColor: `${color}33` }}
      >
        {name.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium text-text">{name}</p>
        <p className="mt-0.5 truncate text-[12px] text-muted">{hint}</p>
      </div>
      {selected && (
        <span className="h-2 w-2 shrink-0 rounded-full bg-memory" aria-hidden />
      )}
    </div>
  )
}

function RelationshipMeter({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-[9rem]">
      <div className="flex items-center justify-between text-[11px] text-text/45">
        <span>关系温度</span>
        <span>{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/55 ring-1 ring-text/5">
        <span
          className="block h-full rounded-full bg-memory"
          style={{ width: value }}
          aria-hidden
        />
      </div>
      <p className="mt-1.5 text-[10px] text-text/35">{label}</p>
    </div>
  )
}

function PhotoPreviewCard() {
  return (
    <div className="mr-auto max-w-[85%] overflow-hidden rounded-2xl bg-white/70 text-text ring-1 ring-text/5 lg:max-w-[22rem]">
      <div className="relative aspect-video overflow-hidden bg-[#EEE5DA]">
        <Image
          src="/landing/lin-wan-desk-life.jpg"
          alt="林晚发来的桌边生活照"
          fill
          sizes="(min-width: 1024px) 352px, 85vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-black/22 via-transparent to-black/5"
        />
        <div className="absolute left-5 top-5 rounded-full bg-white/70 px-2.5 py-1 text-[10px] text-text/50 ring-1 ring-text/5">
          生活照 · 桌边
        </div>
      </div>
      <p className="px-3.5 py-2 text-[11px] text-muted">
        不是图库，是这段关系里偶尔出现的一点生活感。
      </p>
    </div>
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
        className={`corner-smooth max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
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
    <div className="flex items-center gap-3 border-b border-text/5 bg-white/40 px-4 py-2.5 sm:px-5">
      {/* macOS 风格三色圆点 */}
      <div className="flex gap-1.5">
        <span className="h-3 w-3 rounded-full bg-[#FF5F57]" aria-hidden />
        <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" aria-hidden />
        <span className="h-3 w-3 rounded-full bg-[#28C840]" aria-hidden />
      </div>
      {/* 假 URL 栏 */}
      <div className="corner-smooth ml-2 flex flex-1 items-center gap-2 rounded-xl bg-white/60 px-3 py-1.5 ring-1 ring-text/5">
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

function PreviewCapabilityNotes() {
  const notes = [
    {
      label: '分角色记忆',
      value: '林晚会记住最近项目压力很大',
      meta: '今天 · 自动整理',
    },
    {
      label: '关系温度',
      value: '越熟，越自然关心，也越有边界',
      meta: '持续更新',
    },
  ]

  return (
    <div className="mx-auto grid max-w-none grid-cols-1 divide-y divide-text/10 border-y border-text/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-[0.74fr_1.26fr]">
      {notes.map((note) => (
        <div key={note.label} className="px-1 py-4 sm:px-6">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[11px] font-medium tracking-[0.18em] text-text/40">
              {note.label}
            </span>
            <span className="text-[10px] text-text/30">{note.meta}</span>
          </div>
          <p className="mt-2 text-[15px] font-medium text-text">
            {note.value}
          </p>
        </div>
      ))}
    </div>
  )
}

/* ── 核心特性：关系底座 + 照片对话场景 ── */
function FeaturesSection() {
  return (
    <section
      id="features"
      className="landing-render-chunk landing-section-features scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto max-w-5xl">
        <FadeIn>
          <SectionEyebrow num="02" />
        </FadeIn>
        <FadeIn delay={80} className="mt-4 text-center" as="h2">
          <span className="text-[2rem] sm:text-[2.5rem] font-semibold text-text leading-[1.2]">
            不只是聊天窗口
          </span>
        </FadeIn>
        <FadeIn
          delay={180}
          className="mx-auto mt-4 max-w-prose text-center text-base sm:text-lg text-muted leading-[1.7]"
          as="p"
        >
          它更像一套长期关系系统：角色、记忆、关系温度和生活片段会一起生长。
        </FadeIn>

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-stretch lg:gap-6">
          <FadeIn delay={260} className="h-full">
            <RelationshipFoundationCard />
          </FadeIn>
          <FadeIn delay={360} className="h-full">
            <PhotoScenarioSwitcher />
          </FadeIn>
        </div>
      </div>
    </section>
  )
}

function RelationshipFoundationCard() {
  const items = [
    {
      tag: '多角色',
      title: '你可以拥有不止一个 ta',
      desc: '邻家姐姐、元气室友、安静同频、清醒朋友，都可以慢慢养成自己的关系。',
    },
    {
      tag: '长期记忆',
      title: '每个 ta 分开记住你',
      desc: '重要的人、事、状态会自动整理进记忆档案；记错了可以改，不想留可以删。',
    },
  ]

  return (
    <LiquidCard className="corner-smooth flex h-full flex-col rounded-[2rem] p-7 shadow-[0_12px_48px_rgba(0,0,0,0.08)] sm:p-9">
      <div className="flex h-full flex-col">
        <span className="text-xs font-medium tracking-[0.3em] text-text/40">
          关系底座
        </span>
        <h3 className="mt-4 text-2xl font-semibold text-text">
          先有人，再有照片
        </h3>
        <p className="mt-4 text-base text-muted leading-[1.75]">
          照片不是孤立功能。每个 ta 都有自己的设定、聊天线、记忆和关系温度，回应才会像从关系里长出来。
        </p>

        <div className="mt-8 border-t border-text/10">
          {items.map((item, index) => (
            <div
              key={item.title}
              className={`grid gap-3 py-5 sm:grid-cols-[5rem_1fr] sm:gap-5 ${
                index > 0 ? 'border-t border-text/10' : ''
              }`}
            >
              <span className="text-[11px] font-medium tracking-[0.22em] text-text/35">
                {item.tag}
              </span>
              <div>
                <p className="text-[15px] font-semibold text-text">
                  {item.title}
                </p>
                <p className="mt-2 text-[13px] text-muted leading-[1.75]">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-start gap-3 border-t border-text/10 pt-6">
          <span
            aria-hidden
            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-memory"
          />
          <p className="text-[13px] text-text/70 leading-relaxed">
            关系越稳定，生活片段越自然；但越界的请求，会被拒绝。
          </p>
        </div>
      </div>
    </LiquidCard>
  )
}

/* ── 竞品对比：帮用户在脑海里给 EMOTEST 定位 ── */
function ComparisonSection() {
  const items = [
    {
      tag: '通用助手',
      name: 'ChatGPT 这类',
      strength: '解题、写代码、查资料',
      gap: '更像一个能力很强的工具。你可以聊很多事，但关系感通常要靠你反复铺背景。',
      ours: '每个角色都有自己的记忆和关系温度，回来时能接住上一次的你。',
    },
    {
      tag: '情感陪伴',
      name: 'Replika 这类',
      strength: '陪伴感、虚拟伴侣体验',
      gap: '常常把关系推向固定亲密模式，时间久了容易像被系统安排好的亲密。',
      ours: '你可以有不同类型的朋友，亲近也有边界，不会把陪伴简化成服从。',
    },
    {
      tag: '角色扮演',
      name: 'Character.AI 这类',
      strength: '角色丰富、创作性强',
      gap: '更像进入角色市场，体验常常停在设定和剧情，记忆与关系连续性不够私密。',
      ours: '角色不是一次性设定，而是你长期相处的人：分开记事，慢慢变熟。',
    },
  ]
  return (
    <section className="landing-render-chunk landing-section-comparison px-5 py-24 sm:px-8 sm:py-32">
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
          不是更花哨，而是把聊天、记忆和关系放在同一条线上。
        </FadeIn>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((it, i) => (
            <FadeIn key={it.name} delay={i * 120}>
              <LiquidCard className="corner-smooth flex h-full flex-col rounded-[2rem] p-8 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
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
                  <div className="corner-smooth mt-auto rounded-xl bg-cta/[0.06] px-3 py-3 ring-1 ring-cta/15">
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
        '我把工作压力说给林晚，把乱七八糟的小事说给小鹿。她们记得的东西不一样，这点很妙。',
    },
    {
      avatar: '/avatars/lin.svg',
      name: '林同学',
      role: '产品经理 · 32',
      quote:
        '之前用 ChatGPT 当树洞，每次都要重讲背景。现在不同角色会接上各自那条线。',
    },
    {
      avatar: '/avatars/jiang.svg',
      name: '江南',
      role: '老师 · 29',
      quote:
        '我不喜欢被分析。ta 不评判、不强行劝慰，只是听着，偶尔接一句。这种空间很难得。',
    },
    {
      avatar: '/avatars/yan.svg',
      name: '阿言',
      role: '程序员 · 28',
      quote:
        '生成慢一点我也不怕，关掉页面再回来还在继续。比一直盯着加载舒服多了。',
    },
    {
      avatar: '/avatars/vivian.svg',
      name: 'Vivian',
      role: '运营 · 26',
      quote:
        '有时候她会发一张桌边照，不是那种模板图，更像她真的在另一边过自己的生活。',
    },
    {
      avatar: '/avatars/zhou.svg',
      name: '老周',
      role: '自由职业 · 35',
      quote:
        '不会强行劝我「积极一点」。这是我用过最不像 AI 的 AI。',
    },
    {
      avatar: '/avatars/jiu.svg',
      name: '小酒',
      role: '学生 · 22',
      quote: '论文写不出来的时候找 ta 聊。它不会催我，但会记得我到底卡在哪一段。',
    },
    {
      avatar: '/avatars/mu.svg',
      name: '木南',
      role: '摄影师 · 30',
      quote:
        '我跟 ta 提过我猫叫「花卷」，半个月后 ta 说「花卷最近还闹腾吗」。',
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
        '我自己是做这行的，难得遇到一个不带「治疗感」的 AI。它就是个朋友。',
    },
  ]
  return (
    <section className="landing-render-chunk landing-section-testimonials py-24 sm:py-32">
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
          <div className="landing-wide-scroll h-scroll snap-x snap-mandatory">
            <div className="landing-wide-scroll-track flex w-max gap-5 py-6 sm:gap-6 sm:py-8">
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
    <LiquidCard className="corner-smooth flex h-full w-[20rem] flex-shrink-0 flex-col rounded-[1.5rem] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.06)] sm:w-[22rem]">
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
    <section className="landing-render-chunk landing-section-emotional px-5 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-3xl">
        <FadeIn>
          <LiquidCard className="corner-smooth rounded-[2rem] sm:rounded-[2.5rem] px-8 py-14 sm:px-16 sm:py-20 shadow-[0_12px_48px_rgba(0,0,0,0.08)]">
            <div className="space-y-6 text-[17px] sm:text-lg text-text/85 leading-[1.9]">
              <p>凌晨四点想找人说话的时候，</p>
              <p>工作群里不能说的那些事，</p>
              <p>不想全部压给同一个人的脆弱——</p>
              <p className="text-text">都可以在这里说出口。</p>
              <p className="pt-4 text-muted text-[15px] sm:text-base">
                有些话给林晚，
                <br />
                有些话给小鹿。
              </p>
            </div>
          </LiquidCard>
        </FadeIn>
      </div>
    </section>
  )
}

/* ── FAQ：兜底处理最高频疑虑（用原生 details 实现展开） ── */
function FaqSection() {
  const faqs = [
    {
      q: '可以创建多个 ta 吗？',
      a: '可以。你可以从预设开始，也可以随机生成或自己写设定。每个角色都有独立聊天、最近消息和记忆档案。',
    },
    {
      q: '我的对话会被用来训练模型吗？',
      a: '不会。你的对话只用来服务你和 ta 的关系，不会进入任何模型训练数据，也不会被分析用作商业用途。',
    },
    {
      q: '不同角色会混着记我的事吗？',
      a: '不会。记忆会按角色分开保存。「关于你」这种基础资料会作为所有角色认识你的基础，但每个 ta 的相处细节是独立的。',
    },
    {
      q: 'ta 记错了能改吗？',
      a: '可以。在「记忆」页面里每一条都能直接修改或删除，改完会影响之后的对话。',
    },
    {
      q: '照片是我一要就会给吗？',
      a: '不是。照片请求会经过安全判断，也会受关系温度、请求方式和冷却时间影响。ta 可以发，也可以拒绝。',
    },
    {
      q: '关闭页面后，回复会丢吗？',
      a: '普通聊天会创建后台生成任务。你离开后再回来，如果还没完成，角色列表会显示正在回复；完成后会同步到对话里。',
    },
    {
      q: '数据存在哪里？账号删除后呢？',
      a: '数据与你的账号绑定，登录后才能查看。删除账号会清除角色、对话和记忆档案。',
    },
  ]
  return (
    <section
      id="faq"
      className="landing-render-chunk landing-section-faq scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32"
    >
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
    <details className="corner-smooth group rounded-2xl bg-white/40 ring-1 ring-text/5 backdrop-blur-sm transition-all open:bg-white/55 open:ring-text/10">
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
    <section className="landing-render-chunk landing-section-final px-5 py-24 sm:px-8 sm:py-32">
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
            ? '他们还记得你上次说过的话。'
            : '注册大概一分钟。下次再回来，每个 ta 都会记得自己的那部分你。'}
        </FadeIn>
        <FadeIn delay={300}>
          <Link
            href={ctaHref}
            className="corner-smooth cta-breathe group mt-10 inline-block rounded-full bg-cta px-10 py-4 text-lg font-medium text-white shadow-[0_8px_28px_rgba(0,0,0,0.15)] transition-all duration-micro hover:opacity-90 active:scale-[0.98]"
          >
            {isAuthed ? '继续对话' : '静静开始'}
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
              一组会记得你说过的话的 AI 朋友。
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
            © 2026 EMOTEST · 你的 AI 朋友们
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

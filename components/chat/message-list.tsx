import { useMemo } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  /* 老消息有 createdAt，新生成的没有（视为今天） */
  createdAt?: string | null
}

interface Props {
  messages: Message[]
  isLoading: boolean
  aiName: string
  userNickname: string | null
  /* 流式中的最后一条 AI 消息 id，气泡末尾会显示闪烁光标 */
  streamingId?: string | null
  /* 空状态快捷话题点击 */
  onQuickTopic?: (text: string) => void
  /* 记忆 id → 标题映射，AI 消息中检测到 <<memory:id>> 标记时显示 chip */
  memoryMap?: Record<string, string>
}

/* 解析 AI 输出文本中的 <<memory:id>> 标记，返回干净内容 + 引用的 ids */
const MEMORY_TAG_RE = /<<memory:([^>\s]+)>>/g
function parseMemoryRefs(content: string): { clean: string; refs: string[] } {
  const refs: string[] = []
  let m: RegExpExecArray | null
  while ((m = MEMORY_TAG_RE.exec(content)) !== null) {
    if (m[1]) refs.push(m[1])
  }
  const clean = content.replace(MEMORY_TAG_RE, '').trimEnd()
  return { clean, refs }
}

/* 空状态快捷话题：点击直接发送。三个话题分别覆盖「好奇 / 陪伴 / 倾诉」三类动机 */
const QUICK_TOPICS = ['介绍一下自己', '想找人说说话', '今天有点累']

/* 给一个 ISO 时间戳算「今天 / 昨天 / X月X日」分组 label */
function dayLabel(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d >= today) return '今天'
  if (d >= yesterday) return '昨天'
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}月${d.getDate()}日`
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

/* 时段化开场白：4 档，每档多句备选。
   模板占位：
     {NB} = 昵称在开头（「XX，」），无昵称时空
     {NA} = 昵称跟在句中或尾（「，XX」），无昵称时空 */
type Greeting = { primary: string; sub: string }

const GREETINGS_MORNING: Greeting[] = [
  { primary: '{NB}早安呀。', sub: '新的一天，慢慢开始。' },
  { primary: '{NB}早。', sub: '睡得还好吗？' },
  { primary: '嗨{NA}。', sub: '今天打算做点什么？' },
  { primary: '{NB}起床啦。', sub: '我在。' },
]
const GREETINGS_DAY: Greeting[] = [
  { primary: '{NB}你来啦。', sub: '今天怎么样？' },
  { primary: '嗯{NA}。', sub: '想说点什么，我都听着。' },
  { primary: '嗨{NA}。', sub: '在忙什么呢？' },
  { primary: '{NB}中午好。', sub: '吃了什么？' },
]
const GREETINGS_EVENING: Greeting[] = [
  { primary: '{NB}你回来啦。', sub: '今天累不累？' },
  { primary: '晚上好{NA}。', sub: '晚饭吃了吗？' },
  { primary: '嗨{NA}。', sub: '今天过得怎么样？' },
  { primary: '{NB}今天辛苦啦。', sub: '想跟我聊聊吗？' },
]
const GREETINGS_NIGHT: Greeting[] = [
  { primary: '{NB}还醒着呢。', sub: '想聊聊吗？我在。' },
  { primary: '夜深了{NA}。', sub: '睡不着吗？' },
  { primary: '{NB}这么晚啦。', sub: '有什么放不下的事？' },
  { primary: '嗨{NA}。', sub: '今天还撑得住吗？' },
]

function pickGreeting(nickname: string | null): Greeting {
  const hour = new Date().getHours()
  const pool =
    hour >= 5 && hour < 11
      ? GREETINGS_MORNING
      : hour >= 11 && hour < 18
        ? GREETINGS_DAY
        : hour >= 18 && hour < 23
          ? GREETINGS_EVENING
          : GREETINGS_NIGHT
  const picked = pool[Math.floor(Math.random() * pool.length)]
  /* 有昵称时：NB = "XX，"  NA = "，XX"；没昵称两个都为空，句子退化为通用版本 */
  const NB = nickname ? `${nickname}，` : ''
  const NA = nickname ? `，${nickname}` : ''
  return {
    primary: picked.primary.replace('{NB}', NB).replace('{NA}', NA),
    sub: picked.sub,
  }
}

export function MessageList({
  messages,
  isLoading,
  aiName,
  userNickname,
  streamingId,
  onQuickTopic,
  memoryMap,
}: Props) {
  /* mount 时随机选一句开场白并锁住，避免每次重渲染都换 */
  const greeting = useMemo(() => pickGreeting(userNickname), [userNickname])

  if (messages.length === 0) {
    return (
      <div className="flex flex-col gap-4 pt-2">
        {/* 头像 + 时段化问候 */}
        <div className="flex items-start gap-3">
          <AiAvatar name={aiName} />
          <div>
            <p className="text-[15px] text-text leading-relaxed">
              {greeting.primary}
            </p>
            <p className="mt-1 text-sm text-muted">
              {greeting.sub}
            </p>
          </div>
        </div>

        {/* 快捷话题 chip */}
        {onQuickTopic && (
          <div className="flex flex-wrap gap-2 pl-6">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => onQuickTopic(topic)}
                disabled={isLoading}
                className={cn(
                  'rounded-full bg-white/50 px-3.5 py-1.5 text-[13px] text-text/70 ring-1 ring-inset ring-black/5',
                  'transition-all duration-micro hover:bg-white/80 hover:text-text',
                  'disabled:opacity-40 disabled:cursor-not-allowed',
                )}
              >
                {topic}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  /* 流式中的占位 typing dots：只在 AI 还没开始说话时显示 */
  const lastMsg = messages[messages.length - 1]
  const showTypingDots = isLoading && lastMsg?.role !== 'assistant'

  /* 分天分隔线：相邻消息的 dayLabel 不同时插入 */
  let lastDay: string | null = null

  return (
    <div className="space-y-1">
      {messages.map((msg, i) => {
        const prevRole = messages[i - 1]?.role
        const gapClass = prevRole && prevRole !== msg.role ? 'mt-5' : 'mt-1.5'
        /* 连续 AI 消息只在第一条显示头像 */
        const showAvatar = msg.role === 'assistant' && prevRole !== 'assistant'
        const isStreamingThis = msg.id === streamingId

        /* 当前消息所属的日期 label；新消息无 createdAt 视为今天 */
        const thisDay = msg.createdAt ? dayLabel(msg.createdAt) : '今天'
        const showDayDivider = thisDay !== lastDay
        lastDay = thisDay

        return (
          <div key={msg.id}>
            {showDayDivider && (
              <div className="my-6 flex items-center justify-center">
                <span className="rounded-full bg-white/40 px-3 py-0.5 text-[11px] text-text/50">
                  {thisDay}
                </span>
              </div>
            )}
            <div
              className={cn(
                'flex',
                msg.role === 'user' ? 'justify-end' : 'justify-start',
                /* 第一条 & 已插入分隔线时不再额外加 gap */
                !showDayDivider && gapClass,
              )}
            >
              {msg.role === 'assistant' ? (
                <AiBubble
                  showAvatar={showAvatar}
                  streaming={isStreamingThis}
                  content={msg.content}
                  memoryMap={memoryMap}
                  aiName={aiName}
                />
              ) : (
                <UserBubble>{msg.content}</UserBubble>
              )}
            </div>
          </div>
        )
      })}

      {showTypingDots && (
        <div className="mt-1.5 flex justify-start">
          <div className="flex items-start gap-3">
            <AiAvatar name={aiName} />
            {/* 不再用容器气泡，三个点裸排紧贴头像，更轻、不与背景冲突 */}
            <div className="flex h-6 items-center">
              <TypingDots />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* AI 头像：首字母 + 三色暖渐变 */
function AiAvatar({ name }: { name: string }) {
  const initial = (name?.[0] ?? '✦').toUpperCase()
  return (
    <span
      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-medium text-white shadow-[0_2px_6px_rgba(0,0,0,0.10)]"
      style={{
        backgroundImage:
          'linear-gradient(135deg, #F4BCAA 0%, #C8B9D8 55%, #B4D7C5 100%)',
      }}
      aria-hidden
    >
      {initial}
    </span>
  )
}

function AiBubble({
  content,
  showAvatar,
  streaming,
  memoryMap,
  aiName,
}: {
  content: string
  showAvatar: boolean
  streaming?: boolean
  memoryMap?: Record<string, string>
  aiName: string
}) {
  /* 流式中先不解析（避免半截标记被误删），输出完成后解析 */
  const { clean, refs } = streaming
    ? { clean: content, refs: [] as string[] }
    : parseMemoryRefs(content)

  /* 只显示在 memoryMap 里能找到的引用（避免模型胡编 id） */
  const validRefs = refs.filter((id) => memoryMap?.[id])

  return (
    <div className="group/bubble flex max-w-[80%] items-start gap-3">
      {showAvatar ? (
        <AiAvatar name={aiName} />
      ) : (
        <span className="mt-0.5 h-6 w-6 shrink-0" />
      )}
      <div className="flex flex-col gap-1.5">
        <div className="relative">
          <p className="text-[15px] text-ai-text leading-relaxed whitespace-pre-wrap">
            {clean}
            {streaming && <span className="streaming-cursor" aria-hidden>▌</span>}
          </p>
          {!streaming && clean && <CopyButton text={clean} />}
        </div>
        {validRefs.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {validRefs.map((id) => (
              <Link
                key={id}
                href={`/memory#mem-${id}`}
                className={cn(
                  'chip-enter inline-flex items-center gap-1 rounded-full bg-memory/10 px-2.5 py-0.5',
                  'text-[11px] text-memory ring-1 ring-inset ring-memory/20',
                  'transition-colors hover:bg-memory/15',
                )}
              >
                <span className="opacity-60">想起了 ·</span>
                <span className="font-medium">{memoryMap![id]}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function UserBubble({ children }: { children: string }) {
  return (
    <div className="group/bubble relative max-w-[78%]">
      <div className="rounded-[1.4rem] bg-user px-4 py-2.5 text-[15px] text-white leading-relaxed whitespace-pre-wrap">
        {children}
      </div>
      <CopyButton text={children} variant="onDark" />
    </div>
  )
}

/* hover/长按显示的复制按钮。沿用胶囊小圆形；onDark 模式给用户气泡用 */
function CopyButton({ text, variant = 'onLight' }: { text: string; variant?: 'onLight' | 'onDark' }) {
  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已复制')
    } catch {
      toast.error('复制失败')
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="复制消息"
      className={cn(
        'absolute -bottom-2 right-0 flex h-6 w-6 items-center justify-center rounded-full',
        'opacity-0 transition-opacity duration-micro group-hover/bubble:opacity-100 focus:opacity-100',
        variant === 'onLight'
          ? 'bg-white/80 text-text/70 ring-1 ring-inset ring-black/5 shadow-[0_2px_8px_rgba(0,0,0,0.06)] hover:text-text'
          : 'bg-white/95 text-text/70 ring-1 ring-inset ring-black/5 shadow-[0_2px_8px_rgba(0,0,0,0.10)] hover:text-text',
      )}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
    </button>
  )
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 h-4">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-ai-text/25 animate-bounce"
          style={{ animationDelay: `${i * 0.18}s`, animationDuration: '0.9s' }}
        />
      ))}
    </div>
  )
}

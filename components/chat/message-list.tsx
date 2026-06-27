import Link from 'next/link'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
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

/* 空状态快捷话题：点击直接发送 */
const QUICK_TOPICS = ['介绍一下自己', '聊聊今天', '随便聊聊']

export function MessageList({
  messages,
  isLoading,
  aiName,
  userNickname,
  streamingId,
  onQuickTopic,
  memoryMap,
}: Props) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-col gap-4 pt-2">
        {/* 头像 + 简短问候 + 引导文字 */}
        <div className="flex items-start gap-3">
          <AiAvatar name={aiName} />
          <div>
            <p className="text-[15px] text-text leading-relaxed">
              嗯{userNickname ? `，${userNickname}` : ''}。
            </p>
            <p className="mt-1 text-sm text-muted">
              想说点什么，我都听着。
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
                  'transition-all duration-150 hover:bg-white/80 hover:text-text',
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

  return (
    <div className="space-y-1">
      {messages.map((msg, i) => {
        const prevRole = messages[i - 1]?.role
        const gapClass = prevRole && prevRole !== msg.role ? 'mt-5' : 'mt-1.5'
        /* 连续 AI 消息只在第一条显示头像 */
        const showAvatar = msg.role === 'assistant' && prevRole !== 'assistant'
        const isStreamingThis = msg.id === streamingId

        return (
          <div
            key={msg.id}
            className={cn(
              'flex',
              msg.role === 'user' ? 'justify-end' : 'justify-start',
              gapClass,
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
        )
      })}

      {showTypingDots && (
        <div className="mt-1.5 flex justify-start">
          <div className="flex items-start gap-3">
            <AiAvatar name={aiName} />
            <div className="rounded-xl bg-ai px-3.5 py-2.5">
              <TypingDots />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* AI 头像：取名字首字符，配三色暖渐变，比之前的空心圆更有「身份感」 */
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
        'opacity-0 transition-opacity duration-150 group-hover/bubble:opacity-100 focus:opacity-100',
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

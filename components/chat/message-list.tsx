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
}

/* 空状态快捷话题：点击直接发送 */
const QUICK_TOPICS = ['介绍一下自己', '聊聊今天', '随便聊聊']

export function MessageList({
  messages,
  isLoading,
  aiName: _aiName,
  userNickname,
  streamingId,
  onQuickTopic,
}: Props) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-col gap-4 pt-2">
        {/* 头像 + 简短问候 + 引导文字 */}
        <div className="flex items-start gap-3">
          <AiAvatar />
          <div>
            <p className="text-[15px] text-text leading-relaxed">
              嗯{userNickname ? `，${userNickname}` : ''}。
            </p>
            <p className="mt-1 text-sm text-muted">
              今天想聊什么？我在。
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
              <AiBubble showAvatar={showAvatar} streaming={isStreamingThis}>
                {msg.content}
              </AiBubble>
            ) : (
              <UserBubble>{msg.content}</UserBubble>
            )}
          </div>
        )
      })}

      {showTypingDots && (
        <div className="mt-1.5 flex justify-start">
          <div className="flex items-start gap-3">
            <AiAvatar />
            <div className="rounded-xl bg-ai px-3.5 py-2.5">
              <TypingDots />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function AiAvatar() {
  return <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full border border-[#ABABAB]" />
}

function AiBubble({
  children,
  showAvatar,
  streaming,
}: {
  children: React.ReactNode
  showAvatar: boolean
  streaming?: boolean
}) {
  return (
    <div className="flex max-w-[80%] items-start gap-3">
      {showAvatar ? (
        <AiAvatar />
      ) : (
        <span className="mt-1.5 h-3 w-3 shrink-0" />
      )}
      <p className="text-[15px] text-ai-text leading-relaxed whitespace-pre-wrap">
        {children}
        {streaming && <span className="streaming-cursor" aria-hidden>▌</span>}
      </p>
    </div>
  )
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-[78%] rounded-[1.4rem] bg-user px-4 py-2.5 text-[15px] text-white leading-relaxed whitespace-pre-wrap">
      {children}
    </div>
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

/* eslint-disable @next/next/no-img-element */
import { useMemo } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  kind: 'text' | 'image'
  content: string
  imageUrl?: string
  fileName?: string
  /* 老消息有 createdAt，新生成的没有（视为今天） */
  createdAt?: string | null
}

interface Props {
  messages: Message[]
  isLoading: boolean
  userNickname: string | null
  /* 流式中的最后一条 AI 消息 id，气泡末尾会显示闪烁光标 */
  streamingId?: string | null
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
  userNickname,
  streamingId,
  memoryMap,
}: Props) {
  /* mount 时随机选一句开场白并锁住，避免每次重渲染都换 */
  const greeting = useMemo(() => pickGreeting(userNickname), [userNickname])

  if (messages.length === 0) {
    return (
      <div className="pt-[14px]">
        <AiBubble content={`${greeting.primary}\n${greeting.sub}`} memoryMap={memoryMap} />
      </div>
    )
  }

  /* 流式中的占位 typing dots：只在 AI 还没开始说话时显示 */
  const lastMsg = messages[messages.length - 1]
  const showTypingDots = isLoading && lastMsg?.role !== 'assistant'

  return (
    <div>
      {messages.map((msg, i) => {
        const isStreamingThis = msg.id === streamingId

        /* 当前消息所属的日期 label；新消息无 createdAt 视为今天 */
        const thisDay = msg.createdAt ? dayLabel(msg.createdAt) : '今天'
        const prevMsg = messages[i - 1]
        const prevDay = prevMsg
          ? prevMsg.createdAt
            ? dayLabel(prevMsg.createdAt)
            : '今天'
          : null
        const showDayDivider = thisDay !== prevDay

        return (
          <div key={msg.id}>
            {showDayDivider && (
              <div className="mb-[18px] mt-[14px] flex items-center justify-center">
                <span className="corner-smooth rounded-full bg-white/35 px-3 py-1 text-[11px] text-text/50 ring-1 ring-inset ring-white/30 backdrop-blur-md">
                  {thisDay}
                </span>
              </div>
            )}
            <div
              className={cn(
                'mt-[14px] flex',
                msg.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              {msg.kind === 'image' ? (
                <ImageBubble role={msg.role} imageUrl={msg.imageUrl!} fileName={msg.fileName} />
              ) : msg.role === 'assistant' ? (
                <AiBubble
                  streaming={isStreamingThis}
                  content={msg.content}
                  memoryMap={memoryMap}
                />
              ) : (
                <UserBubble>{msg.content}</UserBubble>
              )}
            </div>
          </div>
        )
      })}

      {showTypingDots && (
        <div className="mt-[14px] flex justify-start">
          <div className="corner-smooth relative rounded-[1.375rem] bg-white/75 px-4 py-3 shadow-[0_1px_1px_rgba(0,0,0,0.035),inset_0_1px_0_rgba(255,255,255,0.52),inset_0_0_0_1px_rgba(255,255,255,0.22)] backdrop-blur-[18px]">
            <TypingDots />
          </div>
        </div>
      )}
    </div>
  )
}

function AiBubble({
  content,
  streaming,
  memoryMap,
}: {
  content: string
  streaming?: boolean
  memoryMap?: Record<string, string>
}) {
  /* 流式中先不解析（避免半截标记被误删），输出完成后解析 */
  const { clean, refs } = streaming
    ? { clean: content, refs: [] as string[] }
    : parseMemoryRefs(content)

  /* 只显示在 memoryMap 里能找到的引用（避免模型胡编 id） */
  const validRefs = refs.filter((id) => memoryMap?.[id])

  return (
    <div className="group/bubble relative max-w-[80%]">
      <div className="corner-smooth relative rounded-[1.375rem] bg-white/75 px-4 py-3 shadow-[0_1px_1px_rgba(0,0,0,0.035),inset_0_1px_0_rgba(255,255,255,0.52),inset_0_0_0_1px_rgba(255,255,255,0.22)] backdrop-blur-[18px]">
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            <p className="text-[15px] text-ai-text leading-relaxed whitespace-pre-wrap">
              {clean}
              {streaming && <span className="streaming-cursor" aria-hidden>▌</span>}
            </p>
          </div>
          {validRefs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {validRefs.map((id) => (
                <Link
                  key={id}
                  href={`/memory#mem-${id}`}
                  className={cn(
                    'corner-smooth chip-enter inline-flex items-center gap-1 rounded-full bg-memory/10 px-2.5 py-0.5',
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
    </div>
  )
}

function UserBubble({ children }: { children: string }) {
  return (
    <div className="group/bubble relative max-w-[78%]">
      <div className="corner-smooth relative rounded-[1.375rem] bg-cta/90 px-4 py-3 text-[15px] leading-relaxed text-white/95 shadow-[0_1px_1px_rgba(0,0,0,0.035),inset_0_1px_0_rgba(255,255,255,0.20),inset_0_0_0_1px_rgba(255,255,255,0.14)] backdrop-blur-[18px] whitespace-pre-wrap">
        {children}
      </div>
    </div>
  )
}

function ImageBubble({
  role,
  imageUrl,
  fileName,
}: {
  role: 'user' | 'assistant'
  imageUrl: string
  fileName?: string
}) {
  const isUser = role === 'user'
  return (
    <div className="relative max-w-[78%]">
      <div
        className={cn(
          'corner-smooth relative overflow-hidden rounded-[1.375rem] p-1 shadow-[0_1px_1px_rgba(0,0,0,0.035),inset_0_1px_0_rgba(255,255,255,0.20),inset_0_0_0_1px_rgba(255,255,255,0.14)] backdrop-blur-[18px]',
          isUser ? 'bg-cta/75' : 'bg-white/75',
        )}
      >
        <img
          src={imageUrl}
          alt={isUser
            ? fileName
              ? `已上传的图片：${fileName}`
              : '已上传的图片预览'
            : 'AI 生成的照片'}
          className="corner-smooth block max-h-[270px] w-full max-w-[240px] rounded-[1.125rem] object-cover"
        />
      </div>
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

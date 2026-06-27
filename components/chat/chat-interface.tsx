'use client'

import { useChat } from '@ai-sdk/react'
import { TextStreamChatTransport, generateId, type UIMessage } from 'ai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { MessageList } from './message-list'
import { InputBar } from './input-bar'
import { MemoryBanner } from './memory-banner'
import { extractMemory } from '@/app/actions/memory'

interface Props {
  aiName: string
  userNickname: string | null
  initialMessages: Array<{ role: 'user' | 'assistant'; content: string; createdAt?: string }>
  /* 记忆 id → 标题的映射，供 AiBubble 渲染「想起了·X」chip */
  memoryMap: Record<string, string>
}

/* 把 server 端的历史消息转换为 UIMessage，同时建立 id → createdAt 映射 */
function toUIMessages(
  msgs: Array<{ role: 'user' | 'assistant'; content: string; createdAt?: string }>,
): { ui: UIMessage[]; createdAtMap: Record<string, string> } {
  const createdAtMap: Record<string, string> = {}
  const ui = msgs.map((msg) => {
    const id = generateId()
    if (msg.createdAt) createdAtMap[id] = msg.createdAt
    return {
      id,
      role: msg.role,
      parts: [{ type: 'text' as const, text: msg.content }],
    } as UIMessage
  })
  return { ui, createdAtMap }
}

function extractText(msg: UIMessage): string {
  return msg.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { type: 'text'; text: string }).text)
    .join('')
}

export function ChatInterface({ aiName, userNickname, initialMessages, memoryMap }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [newMsgCount, setNewMsgCount] = useState(0)
  const [input, setInput] = useState('')
  const sessionTurnRef = useRef(0)
  /* 本次对话中已经显示过 banner 吗——只在首次保存时显示一次，避免反复打扰 */
  const bannerShownRef = useRef(false)
  const [savedMemoryTitle, setSavedMemoryTitle] = useState<string | null>(null)

  const { ui: initMsgs, createdAtMap: initialCreatedAtMap } = useMemo(
    () => toUIMessages(initialMessages),
    [],  // eslint-disable-line
  )

  const { messages, sendMessage, status, stop } = useChat({
    transport: new TextStreamChatTransport({ api: '/api/chat' }),
    messages: initMsgs,
    onError(err) {
      console.error('[chat] 错误:', err)
      toast.error('发送失败，请重试')
    },
    onFinish() {
      sessionTurnRef.current += 1
      /* 每轮都尝试提炼；本会话首次保存成功时弹 banner */
      extractMemory()
        .then((r) => {
          if (r.saved && !bannerShownRef.current) {
            bannerShownRef.current = true
            setSavedMemoryTitle(r.title)
          }
        })
        .catch((e) => console.error('[extractMemory] 调用失败:', e))
      if (!isAtBottom) {
        setNewMsgCount((c) => c + 1)
      }
    },
  })

  const isLoading = status === 'submitted' || status === 'streaming'

  const displayMessages = messages
    .filter((m): m is UIMessage & { role: 'user' | 'assistant' } =>
      m.role === 'user' || m.role === 'assistant'
    )
    .map((m) => ({
      id: m.id,
      role: m.role,
      content: extractText(m),
      /* 新消息没有 createdAt 视为今天；老消息用 initialCreatedAtMap 查 */
      createdAt: initialCreatedAtMap[m.id] ?? null,
    }))

  /* 流式中的最后一条 AI 消息 id（用于在该气泡末尾显示闪烁光标） */
  const lastMsg = displayMessages[displayMessages.length - 1]
  const streamingId =
    status === 'streaming' && lastMsg?.role === 'assistant' ? lastMsg.id : null

  /* 快捷话题：点击直接发送 */
  const handleQuickTopic = useCallback(
    (text: string) => {
      if (isLoading) return
      sendMessage({ text })
    },
    [isLoading, sendMessage],
  )

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = input.trim()
    if (!text || isLoading) return
    setInput('')
    sendMessage({ text })
  }

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      setIsAtBottom(atBottom)
      if (atBottom) setNewMsgCount(0)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (isAtBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isAtBottom])

  return (
    <div className="relative flex h-full flex-col">
      {/* 记忆写入提示条幅 */}
      <MemoryBanner title={savedMemoryTitle} onClose={() => setSavedMemoryTitle(null)} />

      {/* 消息列表：顶部/底部渐隐遮罩，避免内容在卡片圆角处被硬切 */}
      <div
        ref={listRef}
        className="chat-scroll flex-1 overflow-y-auto px-6 pt-8 pb-4"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0, black 28px, black calc(100% - 16px), transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0, black 28px, black calc(100% - 16px), transparent 100%)',
        }}
      >
        <MessageList
          messages={displayMessages}
          isLoading={isLoading}
          aiName={aiName}
          userNickname={userNickname}
          streamingId={streamingId}
          onQuickTopic={handleQuickTopic}
          memoryMap={memoryMap}
        />
        <div ref={bottomRef} />
      </div>

      {/* 新消息提示浮层 */}
      {newMsgCount > 0 && (
        <button
          onClick={() => {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            setNewMsgCount(0)
          }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm text-muted shadow-lg"
        >
          ↓ {newMsgCount} 条新消息
        </button>
      )}

      {/* 输入栏 */}
      <InputBar
        input={input}
        isLoading={isLoading}
        aiName={aiName}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onStop={stop}
      />
    </div>
  )
}

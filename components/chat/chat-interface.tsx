'use client'

import { useChat } from '@ai-sdk/react'
import { TextStreamChatTransport, generateId, type UIMessage } from 'ai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { MessageList } from './message-list'
import { InputBar } from './input-bar'
import { MemoryBanner } from './memory-banner'
import { extractMemory } from '@/app/actions/memory'
import { clearAllMessages } from '@/app/actions/chat'
import { PortalModal } from '@/components/ui/portal-modal'

interface Props {
  aiName: string
  userNickname: string | null
  initialMessages: Array<{ role: 'user' | 'assistant'; content: string; createdAt?: string }>
  /* 记忆 id → 标题的映射，供 AiBubble 渲染「想起了·X」chip */
  memoryMap: Record<string, string>
}

type DisplayMessage = {
  id: string
  role: 'user' | 'assistant'
  kind: 'text' | 'image'
  content: string
  imageUrl?: string
  fileName?: string
  createdAt: string | null
}

type LocalImageMessage = DisplayMessage & {
  afterMessageCount: number
  sequence: number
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
  const objectUrlsRef = useRef<string[]>([])
  const imageSequenceRef = useRef(0)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [newMsgCount, setNewMsgCount] = useState(0)
  const [input, setInput] = useState('')
  const [localImageMessages, setLocalImageMessages] = useState<LocalImageMessage[]>([])
  const sessionTurnRef = useRef(0)
  /* 本次对话中已经显示过 banner 吗——只在首次保存时显示一次，避免反复打扰 */
  const bannerShownRef = useRef(false)
  const [savedMemoryTitle, setSavedMemoryTitle] = useState<string | null>(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [clearing, setClearing] = useState(false)
  const router = useRouter()

  const { ui: initMsgs, createdAtMap: initialCreatedAtMap } = useMemo(
    () => toUIMessages(initialMessages),
    [],  // eslint-disable-line
  )

  const { messages, sendMessage, status, setMessages } = useChat({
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

  const displayMessages = useMemo<DisplayMessage[]>(() => {
    const textMessages = messages
      .filter((m): m is UIMessage & { role: 'user' | 'assistant' } =>
        m.role === 'user' || m.role === 'assistant'
      )
      .map((m) => ({
        id: m.id,
        role: m.role,
        kind: 'text' as const,
        content: extractText(m),
        /* 新消息没有 createdAt 视为今天；老消息用 initialCreatedAtMap 查 */
        createdAt: initialCreatedAtMap[m.id] ?? null,
      }))

    const imagesByAnchor = new Map<number, LocalImageMessage[]>()
    localImageMessages.forEach((msg) => {
      const anchor = Math.min(msg.afterMessageCount, textMessages.length)
      const bucket = imagesByAnchor.get(anchor) ?? []
      bucket.push(msg)
      imagesByAnchor.set(anchor, bucket)
    })

    const combined: DisplayMessage[] = []
    for (let i = 0; i <= textMessages.length; i += 1) {
      const images = imagesByAnchor.get(i)
      if (images) {
        combined.push(
          ...images
            .sort((a, b) => a.sequence - b.sequence)
            .map((msg) => ({
              id: msg.id,
              role: msg.role,
              kind: msg.kind,
              content: msg.content,
              imageUrl: msg.imageUrl,
              fileName: msg.fileName,
              createdAt: msg.createdAt,
            })),
        )
      }
      if (i < textMessages.length) {
        combined.push(textMessages[i])
      }
    }

    return combined
  }, [messages, initialCreatedAtMap, localImageMessages])

  /* 流式中的最后一条 AI 消息 id（用于在该气泡末尾显示闪烁光标） */
  const lastMsg = messages
    .filter((m): m is UIMessage & { role: 'user' | 'assistant' } =>
      m.role === 'user' || m.role === 'assistant'
    )
    .at(-1)
  const streamingId =
    status === 'streaming' && lastMsg?.role === 'assistant' ? lastMsg.id : null

  const clearLocalImages = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrlsRef.current = []
    setLocalImageMessages([])
  }, [])

  /* 清除聊天记录：DB 删消息 + 当前会话 UI 清空（记忆档案保留） */
  async function handleClear() {
    setClearing(true)
    try {
      await clearAllMessages()
      setMessages([])
      clearLocalImages()
      imageSequenceRef.current = 0
      bannerShownRef.current = false
      sessionTurnRef.current = 0
      router.refresh()
      toast.success('聊天记录已清除')
      setShowClearConfirm(false)
    } catch {
      toast.error('清除失败，请重试')
    } finally {
      setClearing(false)
    }
  }

  const handleImageUpload = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('请选择图片文件')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('图片不能超过 10MB')
        return
      }

      const imageUrl = URL.createObjectURL(file)
      objectUrlsRef.current.push(imageUrl)
      setLocalImageMessages((prev) => [
        ...prev,
        {
          id: `local-image-${generateId()}`,
          role: 'user',
          kind: 'image',
          content: '',
          imageUrl,
          fileName: file.name,
          createdAt: null,
          afterMessageCount: messages.length,
          sequence: imageSequenceRef.current++,
        },
      ])
      if (!isAtBottom) {
        setNewMsgCount((c) => c + 1)
      }
    },
    [isAtBottom, messages.length],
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
  }, [messages, localImageMessages, isAtBottom])

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      objectUrlsRef.current = []
    }
  }, [])

  return (
    <div
      data-chat-shell
      className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.16),rgba(255,255,255,0.02)),rgba(238,238,238,0.18)]"
    >
      {/* 记忆写入提示条幅 */}
      <MemoryBanner title={savedMemoryTitle} onClose={() => setSavedMemoryTitle(null)} />

      <header className="grid h-[66px] shrink-0 grid-cols-[3rem_minmax(0,1fr)_3rem] items-center border-b border-white/35 bg-white/35 px-3 backdrop-blur-[26px] supports-[backdrop-filter]:bg-white/30">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="返回"
          className="corner-smooth flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-text transition-all duration-micro ease-soft hover:bg-white/35 active:scale-[0.97]"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="min-w-0 text-center leading-tight">
          <div className="truncate text-[16px] font-semibold text-text">{aiName}</div>
          <div className="mt-1 truncate text-[11px] text-muted">在线 · 记得你的近况</div>
        </div>
        <button
          type="button"
          onClick={() => setShowClearConfirm(true)}
          aria-label="清除聊天记录"
          title="清除聊天记录"
          className="corner-smooth flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-text transition-all duration-micro ease-soft hover:bg-white/35 active:scale-[0.97]"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="6" cy="12" r="1.7" fill="currentColor" />
            <circle cx="12" cy="12" r="1.7" fill="currentColor" />
            <circle cx="18" cy="12" r="1.7" fill="currentColor" />
          </svg>
        </button>
      </header>

      {/* 清除确认弹层 */}
      <PortalModal
        open={showClearConfirm}
        onOpenChange={(open) => {
          if (!open && !clearing) setShowClearConfirm(false)
        }}
        closeOnBackdrop={!clearing}
        labelledBy="clear-chat-title"
        describedBy="clear-chat-description"
        className="space-y-4"
      >
        <h2 id="clear-chat-title" className="font-semibold text-text">清除聊天记录？</h2>
        <p id="clear-chat-description" className="text-sm text-muted">
          所有对话内容会被永久删除，但{aiName}的记忆档案会保留——ta 还是会记得你。
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setShowClearConfirm(false)}
            disabled={clearing}
            className="corner-smooth flex-1 rounded-2xl border border-border py-2.5 text-sm text-muted"
          >
            取消
          </button>
          <button
            onClick={handleClear}
            disabled={clearing}
            className="corner-smooth flex-1 rounded-2xl bg-cta py-2.5 text-sm font-medium text-white disabled:opacity-40"
          >
            {clearing ? '清除中…' : '确认清除'}
          </button>
        </div>
      </PortalModal>

      {/* 消息列表：顶部/底部渐隐遮罩，避免内容在卡片圆角处被硬切 */}
      <div
        ref={listRef}
        className="chat-scroll flex-1 overflow-y-auto px-4 pb-4"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0, black 20px, black calc(100% - 16px), transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0, black 20px, black calc(100% - 16px), transparent 100%)',
        }}
      >
        <MessageList
          messages={displayMessages}
          isLoading={isLoading}
          userNickname={userNickname}
          streamingId={streamingId}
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
          className="corner-smooth absolute bottom-20 left-1/2 -translate-x-1/2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm text-muted shadow-lg"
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
        onImageUpload={handleImageUpload}
      />
    </div>
  )
}

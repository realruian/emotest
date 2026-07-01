'use client'

import { useChat } from '@ai-sdk/react'
import { TextStreamChatTransport, generateId, type UIMessage } from 'ai'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { MessageList } from './message-list'
import { InputBar } from './input-bar'
import { MemoryBanner } from './memory-banner'
import { extractMemory, getMemoryTitleMap } from '@/app/actions/memory'
import { clearAllMessages } from '@/app/actions/chat'
import { recordRelationshipInteraction } from '@/app/actions/relationship'
import { PortalModal } from '@/components/ui/portal-modal'
import {
  getSelfieImageRequestError,
  isContextualPhotoFollowUp,
  isActivityPhotoRequest,
  isSelfieImageRequest,
} from '@/lib/ai/selfie-image-guard'
import {
  pickLifePhotoScene,
  pickLifePhotoSceneByType,
  pickTextOnlyReply,
} from '@/lib/ai/life-photo-scenes'
import {
  DEFAULT_PHOTO_TYPE,
  inferPhotoTypeFromText,
  isCharacterPhotoType,
} from '@/lib/ai/photo-types'
import { isPhotoMetadataMessage } from '@/lib/ai/photo-context'
import type { CharacterPhotoType } from '@/lib/types'

interface Props {
  characterId: string
  aiName: string
  userNickname: string | null
  initialMessages: Array<{ role: 'user' | 'assistant'; content: string; createdAt?: string }>
  initialLocalMessages?: Array<{
    id: string
    role: 'user' | 'assistant'
    kind: 'text' | 'image'
    content: string
    imageUrl?: string
    fileName?: string
    createdAt: string | null
    afterMessageCount: number
  }>
  initialPendingJobId?: string | null
  /* 记忆 id → 标题的映射，供 AiBubble 渲染「想起了·X」chip */
  memoryMap: Record<string, string>
  relationshipWarmth: number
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

type LocalMessage = DisplayMessage & {
  afterMessageCount: number
  sequence: number
}

const PHOTO_COOLDOWN_MS = 15 * 60 * 1000
const PHOTO_CONTEXT_MS = 2 * 60 * 60 * 1000
const MIN_PHOTO_THINK_MS = 900
const MAX_PHOTO_THINK_MS = 2200
const DIRECT_PHOTO_BASE_RATE = 0.34
const ACTIVITY_PHOTO_BASE_RATE = 0.46
const SPECIFIC_PHOTO_BASE_RATE = 0.82
const FOLLOW_UP_PHOTO_BASE_RATE = 0.72

const DEMANDING_PHOTO_RE = /快|赶紧|马上|立刻|现在就|必须|别废话|now|right now/i
const DEV_FORCE_PHOTO_RE = /测试照片|强制照片|debug photo/i

const DIRECT_PHOTO_DECLINES = [
  '等一下……我看了一眼，算了，这张太随手了。先不给你看。',
  '你这么想看啊。先陪我说会儿话，等我想拍了再给你。',
  '差点就发了，但今天这个状态不太想出镜。',
  '可以是可以，但不是你一要我就发的那种。先欠着。',
]

const PHOTO_COOLDOWN_REPLIES = [
  '刚刚不是给你看过了嘛，等会儿再说。',
  '今天照片先省着点，再发就不像随手拍了。',
  '刚才已经给你看过啦，别一直惦记这个。',
]

function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomThinkDelay() {
  return MIN_PHOTO_THINK_MS + Math.random() * (MAX_PHOTO_THINK_MS - MIN_PHOTO_THINK_MS)
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function historyWarmthBonus(messageCount: number) {
  if (messageCount >= 80) return 0.24
  if (messageCount >= 40) return 0.18
  if (messageCount >= 16) return 0.12
  if (messageCount >= 6) return 0.06
  return -0.06
}

function hasRecentPhotoContext(lastPhotoAt: number) {
  return lastPhotoAt > 0 && Date.now() - lastPhotoAt < PHOTO_CONTEXT_MS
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

export function ChatInterface({
  characterId,
  aiName,
  userNickname,
  initialMessages,
  initialLocalMessages = [],
  initialPendingJobId = null,
  memoryMap,
  relationshipWarmth,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const objectUrlsRef = useRef<string[]>([])
  const localSequenceRef = useRef(initialLocalMessages.length)
  const sentPhotoCountRef = useRef(0)
  const lastPhotoAtRef = useRef(0)
  const lastPhotoTypeRef = useRef<CharacterPhotoType | null>(null)
  const directPhotoRequestCountRef = useRef(0)
  const photoMoodRef = useRef<number | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [newMsgCount, setNewMsgCount] = useState(0)
  const [input, setInput] = useState('')
  const [memoryTitles, setMemoryTitles] = useState(memoryMap)
  const [localMessages, setLocalMessages] = useState<LocalMessage[]>(
    () => initialLocalMessages.map((message, index) => ({ ...message, sequence: index })),
  )
  const [textGenerating, setTextGenerating] = useState(Boolean(initialPendingJobId))
  const [generatingImage, setGeneratingImage] = useState(false)
  const [photoThinking, setPhotoThinking] = useState(false)
  const activeJobIdRef = useRef<string | null>(null)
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

  const transport = useMemo(
    () => new TextStreamChatTransport({ api: '/api/chat', body: { characterId } }),
    [characterId],
  )

  useEffect(() => {
    let cancelled = false
    getMemoryTitleMap(characterId)
      .then((titles) => {
        if (!cancelled) setMemoryTitles(titles)
      })
      .catch((e) => console.error('[getMemoryTitleMap] 调用失败:', e))

    return () => {
      cancelled = true
    }
  }, [characterId])

  const { messages, status, setMessages } = useChat({
    transport,
    messages: initMsgs,
    onError(err) {
      console.error('[chat] 错误:', err)
      toast.error('发送失败，请重试')
    },
    onFinish() {
      sessionTurnRef.current += 1
      /* 每轮都尝试提炼；本会话首次保存成功时弹 banner */
      extractMemory(characterId)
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
      .filter((m) => !isPhotoMetadataMessage(m.content))

    const messagesByAnchor = new Map<number, LocalMessage[]>()
    localMessages.forEach((msg) => {
      const anchor = Math.min(msg.afterMessageCount, textMessages.length)
      const bucket = messagesByAnchor.get(anchor) ?? []
      bucket.push(msg)
      messagesByAnchor.set(anchor, bucket)
    })

    const combined: DisplayMessage[] = []
    for (let i = 0; i <= textMessages.length; i += 1) {
      const localItems = messagesByAnchor.get(i)
      if (localItems) {
        combined.push(
          ...localItems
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
  }, [messages, initialCreatedAtMap, localMessages])

  /* 流式中的最后一条 AI 消息 id（用于在该气泡末尾显示闪烁光标） */
  const lastMsg = messages
    .filter((m): m is UIMessage & { role: 'user' | 'assistant' } =>
      m.role === 'user' || m.role === 'assistant'
    )
    .at(-1)
  const streamingId =
    status === 'streaming' && lastMsg?.role === 'assistant' ? lastMsg.id : null

  const isBusy = isLoading || textGenerating || generatingImage || photoThinking
  const visibleTextMessageCount = useMemo(
    () => messages
      .filter((m): m is UIMessage & { role: 'user' | 'assistant' } =>
        m.role === 'user' || m.role === 'assistant'
      )
      .map(extractText)
      .filter((content) => !isPhotoMetadataMessage(content))
      .length,
    [messages],
  )

  const clearLocalMessages = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    objectUrlsRef.current = []
    setLocalMessages([])
  }, [])

  const appendLocalMessage = useCallback(
    (
      message: Omit<DisplayMessage, 'id' | 'createdAt'> & {
        imageUrl?: string
        fileName?: string
      },
      afterMessageCount = visibleTextMessageCount,
    ) => {
      setLocalMessages((prev) => [
        ...prev,
        {
          ...message,
          id: `local-${message.kind}-${generateId()}`,
          createdAt: null,
          afterMessageCount,
          sequence: localSequenceRef.current++,
        },
      ])
      if (!isAtBottom) {
        setNewMsgCount((c) => c + 1)
      }
    },
    [isAtBottom, visibleTextMessageCount],
  )

  /* 清除聊天记录：DB 删消息 + 当前会话 UI 清空（记忆档案保留） */
  async function handleClear() {
    setClearing(true)
    try {
      await clearAllMessages(characterId)
      setMessages([])
      clearLocalMessages()
      localSequenceRef.current = 0
      sentPhotoCountRef.current = 0
      lastPhotoAtRef.current = 0
      lastPhotoTypeRef.current = null
      directPhotoRequestCountRef.current = 0
      photoMoodRef.current = null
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
      appendLocalMessage({
        role: 'user',
        kind: 'image',
        content: '',
        imageUrl,
        fileName: file.name,
      })
    },
    [appendLocalMessage],
  )

  const generateSelfieImage = useCallback(
    async (
      text: string,
      afterMessageCount: number,
      sceneId?: string,
      photoType: CharacterPhotoType = DEFAULT_PHOTO_TYPE,
    ) => {
      setGeneratingImage(true)
      try {
        const response = await fetch('/api/chat/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ text, sceneId, photoType, characterId }),
        })
        const data = await response.json().catch(() => null)
        if (!response.ok) {
          throw new Error(data?.error ?? '图片生成失败，请稍后重试')
        }
        if (!data?.imageUrl) {
          throw new Error('图片生成结果为空，请稍后重试')
        }
        if (typeof data.caption === 'string' && data.caption.trim()) {
          appendLocalMessage(
            {
              role: 'assistant',
              kind: 'text',
              content: data.caption.trim(),
            },
            afterMessageCount,
          )
        }
        appendLocalMessage(
          {
            role: 'assistant',
            kind: 'image',
            content: '',
            imageUrl: data.imageUrl,
            fileName: `${aiName}发来的照片`,
          },
          afterMessageCount,
        )
        sentPhotoCountRef.current += 1
        lastPhotoAtRef.current = Date.now()
        lastPhotoTypeRef.current = isCharacterPhotoType(data?.photoType)
          ? data.photoType
          : photoType
        if (
          typeof data.photoContextMessage === 'string' &&
          isPhotoMetadataMessage(data.photoContextMessage)
        ) {
          const contextMessage = {
            id: generateId(),
            role: 'assistant',
            parts: [{ type: 'text' as const, text: data.photoContextMessage }],
          } as UIMessage
          setMessages((current) => [...current, contextMessage])
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : '图片生成失败，请重试')
      } finally {
        setGeneratingImage(false)
      }
    },
    [aiName, appendLocalMessage, characterId, setMessages],
  )

  const respondToPhotoRequest = useCallback(
    async ({
      text,
      afterMessageCount,
      isActivityRequest,
      isPhotoFollowUp,
      historyCount,
    }: {
      text: string
      afterMessageCount: number
      isActivityRequest: boolean
      isPhotoFollowUp: boolean
      historyCount: number
    }) => {
      setPhotoThinking(true)
      try {
        await wait(randomThinkDelay())

        const inferredPhotoType = inferPhotoTypeFromText(
          text,
          lastPhotoTypeRef.current ?? DEFAULT_PHOTO_TYPE,
        )
        const scene = isActivityRequest
          ? pickLifePhotoScene()
          : inferredPhotoType !== DEFAULT_PHOTO_TYPE
            ? pickLifePhotoSceneByType(inferredPhotoType)
            : null
        const requestedPhotoType = scene?.photoType ?? inferredPhotoType
        const now = Date.now()
        const recentlySentPhoto = now - lastPhotoAtRef.current < PHOTO_COOLDOWN_MS
        const isSpecificPhotoRequest =
          !isActivityRequest && requestedPhotoType !== DEFAULT_PHOTO_TYPE
        if (photoMoodRef.current === null) {
          photoMoodRef.current = Math.random()
        }
        const repeatedDirectPenalty = Math.min(directPhotoRequestCountRef.current * 0.06, 0.18)
        const demandingPenalty = DEMANDING_PHOTO_RE.test(text) ? 0.24 : 0
        const cooldownPenalty = recentlySentPhoto
          ? isSpecificPhotoRequest || isPhotoFollowUp
            ? 0.08
            : 0.22
          : 0
        const sentPhotoPenalty = Math.min(
          sentPhotoCountRef.current * (isSpecificPhotoRequest || isPhotoFollowUp ? 0.04 : 0.08),
          isSpecificPhotoRequest || isPhotoFollowUp ? 0.1 : 0.18,
        )
        const moodBonus = photoMoodRef.current * 0.18
        const momentBonus = Math.random() * 0.14
        const shouldForcePhoto =
          process.env.NODE_ENV === 'development' &&
          (DEV_FORCE_PHOTO_RE.test(text) || isSpecificPhotoRequest || isPhotoFollowUp)
        const baseRate = isSpecificPhotoRequest
          ? SPECIFIC_PHOTO_BASE_RATE
          : isPhotoFollowUp
            ? FOLLOW_UP_PHOTO_BASE_RATE
            : isActivityRequest
          ? ACTIVITY_PHOTO_BASE_RATE
          : DIRECT_PHOTO_BASE_RATE
        const sendRate = clamp(
          baseRate +
            historyWarmthBonus(historyCount) +
            relationshipWarmth * 0.24 +
            moodBonus +
            momentBonus -
            repeatedDirectPenalty -
            demandingPenalty -
            cooldownPenalty -
            sentPhotoPenalty,
          0.08,
          isSpecificPhotoRequest || isPhotoFollowUp ? 0.94 : 0.74,
        )

        if (shouldForcePhoto || Math.random() < sendRate) {
          await generateSelfieImage(text, afterMessageCount, scene?.id, requestedPhotoType)
          return
        }

        appendLocalMessage(
          {
            role: 'assistant',
            kind: 'text',
            content: scene
              ? pickTextOnlyReply(scene)
              : recentlySentPhoto
                ? pickOne(PHOTO_COOLDOWN_REPLIES)
                : pickOne(DIRECT_PHOTO_DECLINES),
          },
          afterMessageCount,
        )
      } finally {
        setPhotoThinking(false)
      }
    },
    [appendLocalMessage, generateSelfieImage, relationshipWarmth],
  )

  const appendCompletedAssistantMessage = useCallback(
    (message: { id: string; content: string }) => {
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) return current
        return [
          ...current,
          {
            id: message.id,
            role: 'assistant',
            parts: [{ type: 'text' as const, text: message.content }],
          } as UIMessage,
        ]
      })

      sessionTurnRef.current += 1
      extractMemory(characterId)
        .then((result) => {
          if (result.saved && !bannerShownRef.current) {
            bannerShownRef.current = true
            setSavedMemoryTitle(result.title)
          }
        })
        .catch((error) => console.error('[extractMemory] 调用失败:', error))

      if (!isAtBottom) {
        setNewMsgCount((count) => count + 1)
      }
    },
    [characterId, isAtBottom, setMessages],
  )

  const pollTextJob = useCallback(
    async (jobId: string) => {
      activeJobIdRef.current = jobId
      setTextGenerating(true)

      try {
        for (;;) {
          await wait(1200)
          if (activeJobIdRef.current !== jobId) return

          const response = await fetch(`/api/chat/jobs/${jobId}`)
          const data = await response.json().catch(() => null)
          if (!response.ok) {
            throw new Error(data?.error ?? '同步回复失败')
          }

          if (data?.status === 'completed') {
            if (data.assistantMessage?.id && typeof data.assistantMessage.content === 'string') {
              appendCompletedAssistantMessage({
                id: data.assistantMessage.id,
                content: data.assistantMessage.content,
              })
            }
            return
          }

          if (data?.status === 'failed') {
            throw new Error(data?.error ?? '回复生成失败')
          }
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : '同步回复失败')
      } finally {
        if (activeJobIdRef.current === jobId) {
          activeJobIdRef.current = null
          setTextGenerating(false)
        }
      }
    },
    [appendCompletedAssistantMessage],
  )

  const submitTextJob = useCallback(
    async (text: string) => {
      const localUserId = `local-user-${generateId()}`
      setMessages((current) => [
        ...current,
        {
          id: localUserId,
          role: 'user',
          parts: [{ type: 'text' as const, text }],
        } as UIMessage,
      ])
      setTextGenerating(true)

      try {
        const response = await fetch('/api/chat/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ characterId, text }),
        })
        const data = await response.json().catch(() => null)
        if (!response.ok || !data?.jobId) {
          throw new Error(data?.error ?? '发送失败，请重试')
        }

        void pollTextJob(data.jobId)
      } catch (error) {
        setTextGenerating(false)
        toast.error(error instanceof Error ? error.message : '发送失败，请重试')
      }
    },
    [characterId, pollTextJob, setMessages],
  )

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value)
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = input.trim()
    if (!text || isBusy) return
    setInput('')
    const isDevForcePhotoRequest =
      process.env.NODE_ENV === 'development' && DEV_FORCE_PHOTO_RE.test(text)
    const isDirectPhotoRequest = isSelfieImageRequest(text)
    const isActivityRequest = isActivityPhotoRequest(text)
    const isPhotoFollowUp =
      hasRecentPhotoContext(lastPhotoAtRef.current) && isContextualPhotoFollowUp(text)
    if (isDirectPhotoRequest || isActivityRequest || isDevForcePhotoRequest || isPhotoFollowUp) {
      const afterMessageCount = visibleTextMessageCount
      appendLocalMessage(
        {
          role: 'user',
          kind: 'text',
          content: text,
        },
        afterMessageCount,
      )

      const safetyError = getSelfieImageRequestError(text)
      recordRelationshipInteraction(characterId, text).catch((e) =>
        console.error('[relationship] 本地互动记录失败:', e),
      )
      if (safetyError) {
        appendLocalMessage(
          {
            role: 'assistant',
            kind: 'text',
            content: safetyError,
          },
          afterMessageCount,
        )
        return
      }

      if ((isDirectPhotoRequest || isPhotoFollowUp) && !isDevForcePhotoRequest) {
        directPhotoRequestCountRef.current += 1
      }
      void respondToPhotoRequest({
        text,
        afterMessageCount,
        isActivityRequest,
        isPhotoFollowUp,
        historyCount: messages.length,
      })
      return
    }
    void submitTextJob(text)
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
    if (!initialPendingJobId) return
    const timer = window.setTimeout(() => {
      void pollTextJob(initialPendingJobId)
    }, 0)

    return () => {
      window.clearTimeout(timer)
      if (activeJobIdRef.current === initialPendingJobId) {
        activeJobIdRef.current = null
      }
    }
  }, [initialPendingJobId, pollTextJob])

  useEffect(() => {
    if (isAtBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, localMessages, generatingImage, photoThinking, isAtBottom])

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
          onClick={() => router.push('/chat')}
          onFocus={() => router.prefetch('/chat')}
          onMouseEnter={() => router.prefetch('/chat')}
          onTouchStart={() => router.prefetch('/chat')}
          aria-label="返回角色列表"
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

      {/* 消息列表 */}
      <div
        ref={listRef}
        className="chat-scroll flex-1 overflow-y-auto px-4 pb-4"
      >
        <MessageList
          messages={displayMessages}
          isLoading={isBusy}
          userNickname={userNickname}
          streamingId={streamingId}
          memoryMap={memoryTitles}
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
        isLoading={isBusy}
        aiName={aiName}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onImageUpload={handleImageUpload}
      />
    </div>
  )
}

'use client'

import { useChat } from '@ai-sdk/react'
import { TextStreamChatTransport, generateId, type UIMessage } from 'ai'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MessageList } from './message-list'
import { InputBar } from './input-bar'
import { extractMemory } from '@/app/actions/memory'

interface Props {
  aiName: string
  userNickname: string | null
  initialMessages: Array<{ role: 'user' | 'assistant'; content: string }>
}

function toUIMessages(msgs: Array<{ role: 'user' | 'assistant'; content: string }>): UIMessage[] {
  return msgs.map((msg) => ({
    id: generateId(),
    role: msg.role,
    parts: [{ type: 'text' as const, text: msg.content }],
  }))
}

function extractText(msg: UIMessage): string {
  return msg.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { type: 'text'; text: string }).text)
    .join('')
}

export function ChatInterface({ aiName, userNickname, initialMessages }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [newMsgCount, setNewMsgCount] = useState(0)
  const [input, setInput] = useState('')
  const sessionTurnRef = useRef(0)

  const initMsgs = useMemo(() => toUIMessages(initialMessages), [])  // eslint-disable-line

  const { messages, sendMessage, status, error } = useChat({
    transport: new TextStreamChatTransport({ api: '/api/chat' }),
    messages: initMsgs,
    onFinish() {
      sessionTurnRef.current += 1
      if (sessionTurnRef.current % 5 === 0) {
        extractMemory().catch(() => {})
      }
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
    .map((m) => ({ id: m.id, role: m.role, content: extractText(m) }))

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
      {/* 消息列表 */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-6 py-6">
        <MessageList
          messages={displayMessages}
          isLoading={isLoading}
          aiName={aiName}
          userNickname={userNickname}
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

      {/* 错误提示 */}
      {error && (
        <p className="px-6 py-2 text-center text-sm text-danger">发送失败，请重试</p>
      )}

      {/* 输入栏 */}
      <InputBar
        input={input}
        isLoading={isLoading}
        aiName={aiName}
        onChange={handleChange}
        onSubmit={handleSubmit}
      />
    </div>
  )
}

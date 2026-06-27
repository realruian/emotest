'use client'

import { useRouter } from 'next/navigation'
import type { Memory } from '@/lib/types'
import { MemoryCard } from './memory-card'

interface Props {
  memories: Memory[]
}

export function MemoryList({ memories }: Props) {
  const router = useRouter()

  if (memories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 px-8 text-center">
        {/* 空状态图标（纯 SVG） */}
        <svg width="56" height="56" viewBox="0 0 56 56" fill="none" className="text-border">
          <rect x="8" y="4" width="40" height="48" rx="4" stroke="currentColor" strokeWidth="2" />
          <line x1="16" y1="16" x2="40" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="16" y1="24" x2="40" y2="24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="16" y1="32" x2="28" y2="32" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <p className="text-text font-medium">还没有共同的记忆</p>
        <p className="text-sm text-muted">多聊几次，小敏就会开始记住你说的事</p>
        <button
          onClick={() => router.push('/chat')}
          className="mt-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-surface hover:opacity-90 transition-opacity"
        >
          去聊聊
        </button>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-border">
      {memories.map((memory) => (
        <li key={memory.id}>
          <MemoryCard memory={memory} />
        </li>
      ))}
    </ul>
  )
}

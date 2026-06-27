'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Memory } from '@/lib/types'
import { MemoryCard } from './memory-card'
import { loadMoreMemories } from '@/app/actions/memory'

interface Props {
  initialMemories: Memory[]
  initialHasMore: boolean
}

const PAGE_SIZE = 20

export function MemoryList({ initialMemories, initialHasMore }: Props) {
  const router = useRouter()
  const [list, setList] = useState(initialMemories)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [loading, setLoading] = useState(false)
  const sentinelRef = useRef<HTMLDivElement>(null)

  /* server props 变化时同步 client（删除后 router.refresh 或重新进入页面时） */
  useEffect(() => {
    setList(initialMemories)
    setHasMore(initialHasMore)
  }, [initialMemories, initialHasMore])

  /* 处理从聊天 chip 跳转过来的 hash：滚动定位 + 短暂高亮 */
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hash = window.location.hash
    if (!hash) return
    /* 微小延迟等列表渲染完毕 */
    const t = setTimeout(() => {
      const el = document.getElementById(hash.slice(1))
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.classList.add('memory-flash')
      setTimeout(() => el.classList.remove('memory-flash'), 2100)
    }, 50)
    return () => clearTimeout(t)
  }, [list])

  /* 触底加载更多：sentinel 进入视口时拉下一页 */
  useEffect(() => {
    if (!hasMore || loading) return
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver(
      async (entries) => {
        if (!entries[0].isIntersecting || loading) return
        const last = list[list.length - 1]
        if (!last) return
        setLoading(true)
        try {
          const next = await loadMoreMemories(last.created_at, PAGE_SIZE)
          setList((cur) => [...cur, ...next])
          if (next.length < PAGE_SIZE) setHasMore(false)
        } finally {
          setLoading(false)
        }
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, loading, list])

  /* 本地删除：从列表移除 + 通知 server 同步总数 */
  const handleDeleted = useCallback(
    (id: string) => {
      setList((cur) => cur.filter((m) => m.id !== id))
      router.refresh()
    },
    [router],
  )

  /* 本地编辑：直接更新该条记忆 */
  const handleUpdated = useCallback(
    (id: string, title: string, summary: string) => {
      setList((cur) =>
        cur.map((m) => (m.id === id ? { ...m, title, summary } : m)),
      )
    },
    [],
  )

  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 px-8 text-center">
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
          className="mt-2 rounded-full bg-[#3D3D3D] px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
        >
          去聊聊
        </button>
      </div>
    )
  }

  return (
    <>
      <ul className="divide-y divide-border">
        {list.map((memory) => (
          <li key={memory.id}>
            <MemoryCard
              memory={memory}
              onDeleted={handleDeleted}
              onUpdated={handleUpdated}
            />
          </li>
        ))}
      </ul>

      {hasMore ? (
        <div ref={sentinelRef} className="py-6 text-center text-xs text-muted">
          {loading ? '加载中…' : ''}
        </div>
      ) : list.length > PAGE_SIZE ? (
        <div className="py-6 text-center text-xs text-muted">— 已经是全部 —</div>
      ) : null}
    </>
  )
}

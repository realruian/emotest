'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Memory } from '@/lib/types'
import { MemoryCard } from './memory-card'
import { loadMoreMemories } from '@/app/actions/memory'

/* 按 created_at 划分时间组：今天 / 本周 / 本月 / 更早 */
function groupOf(iso: string): '今天' | '本周' | '本月' | '更早' {
  const d = new Date(iso)
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (d >= todayStart) return '今天'
  /* 本周：从本周一 00:00 开始 */
  const weekday = (now.getDay() + 6) % 7 /* 周一为 0 */
  const weekStart = new Date(todayStart)
  weekStart.setDate(todayStart.getDate() - weekday)
  if (d >= weekStart) return '本周'
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  if (d >= monthStart) return '本月'
  return '更早'
}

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

  /* UNDO 恢复：把记忆按 created_at 倒序插回原位 + refresh 让 header 总数同步 */
  const handleRestored = useCallback(
    (memory: Memory) => {
      setList((cur) => {
        if (cur.some((m) => m.id === memory.id)) return cur
        const next = [...cur, memory]
        next.sort((a, b) => b.created_at.localeCompare(a.created_at))
        return next
      })
      router.refresh()
    },
    [router],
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
        <p className="text-sm text-muted">多聊几次，小梦就会开始记住你说的事</p>
        <button
          onClick={() => router.push('/chat')}
          className="corner-smooth mt-2 rounded-full bg-cta px-6 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
        >
          去聊聊
        </button>
      </div>
    )
  }

  /* 按时间分组：先聚合，再分块渲染。组间大留白，组内卡片小间距 */
  const groups: Array<{ label: string; items: typeof list }> = []
  for (const m of list) {
    const label = groupOf(m.created_at)
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(m)
    else groups.push({ label, items: [m] })
  }

  return (
    <div className="px-4 py-5 space-y-7">
      {groups.map(({ label, items }) => (
        <section key={label}>
          <h3 className="mb-3 px-2 text-[11px] font-medium tracking-[0.25em] text-text/45">
            {label.toUpperCase()}
          </h3>
          <div className="space-y-2.5">
            {items.map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                onDeleted={handleDeleted}
                onUpdated={handleUpdated}
                onRestored={handleRestored}
              />
            ))}
          </div>
        </section>
      ))}

      {hasMore ? (
        <div ref={sentinelRef} className="py-4 text-center text-xs text-muted">
          {loading ? '加载中…' : ''}
        </div>
      ) : list.length > PAGE_SIZE ? (
        <div className="py-4 text-center text-xs text-muted">— 已经是全部 —</div>
      ) : null}
    </div>
  )
}

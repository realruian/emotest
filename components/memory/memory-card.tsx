'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import type { Memory, MemoryType } from '@/lib/types'
import { deleteMemory, restoreMemory } from '@/app/actions/memory'
import { EditSheet } from './edit-sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  memory: Memory
  /* 删除成功后通知父列表本地移除该项 */
  onDeleted: (id: string) => void
  /* 编辑保存成功后通知父列表本地更新该项 */
  onUpdated: (id: string, title: string, summary: string) => void
  /* UNDO 撤销后通知父列表把这条加回去（按 created_at 排序插回原位） */
  onRestored: (memory: Memory) => void
}

/* 格式化日期：同年省略年份 */
function formatDate(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getMonth() + 1}月${d.getDate()}日`
  }
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

/* 记忆类型在 UI 上的轻量标签。
   - 事实是常态，用最弱的灰底
   - 事件用 accent 色（与"原话引用"同语系）
   - 近况用 memory 薰衣草（与卡片左侧小圆点呼应） */
const TYPE_META: Record<MemoryType, { label: string; cls: string }> = {
  fact: { label: '事实', cls: 'bg-black/[0.04] text-text/55' },
  event: { label: '事件', cls: 'bg-accent/10 text-accent' },
  state: { label: '近况', cls: 'bg-memory/15 text-memory' },
}

function MemoryTypeChip({ type }: { type: MemoryType }) {
  const meta = TYPE_META[type] ?? TYPE_META.fact
  return (
    <span className={`corner-smooth rounded-full px-1.5 py-[1px] text-[10px] leading-[14px] ${meta.cls}`}>
      {meta.label}
    </span>
  )
}

export function MemoryCard({ memory, onDeleted, onUpdated, onRestored }: Props) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [quoteExpanded, setQuoteExpanded] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function handleDelete() {
    setDeleteError(null)
    startTransition(async () => {
      try {
        await deleteMemory(memory.id)
        setDeleteOpen(false)
        onDeleted(memory.id)
        /* 5s 内可撤销：toast 的 action 点击后调 restoreMemory，把记忆原样塞回 */
        toast(`已删除「${memory.title}」`, {
          duration: 5000,
          action: {
            label: '撤销',
            onClick: async () => {
              try {
                await restoreMemory({
                  id: memory.id,
                  character_id: memory.character_id,
                  title: memory.title,
                  summary: memory.summary,
                  source_quote: memory.source_quote,
                  memory_type: memory.memory_type,
                  importance: memory.importance,
                  created_at: memory.created_at,
                  updated_at: memory.updated_at,
                })
                onRestored(memory)
                toast.success('已恢复')
              } catch {
                toast.error('恢复失败')
              }
            },
          },
        })
      } catch {
        setDeleteError('删除失败，请重试')
        toast.error('删除失败')
      }
    })
  }

  return (
    <>
      <div
        id={`mem-${memory.id}`}
        className="corner-smooth group/card relative rounded-2xl bg-white/50 backdrop-blur-sm px-5 py-4 ring-1 ring-inset ring-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)] transition-all duration-small ease-soft hover:bg-white/65 hover:ring-black/[0.06] hover:shadow-[0_6px_18px_rgba(0,0,0,0.06)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              {/* 薰衣草小点：复用 --color-memory 强化"记忆"语义 */}
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-memory" />
              <span className="font-medium text-text truncate">{memory.title}</span>
              <span className="ml-auto shrink-0 flex items-center gap-2">
                <MemoryTypeChip type={memory.memory_type} />
                <span className="text-[11px] text-text/40">{formatDate(memory.created_at)}</span>
              </span>
            </div>

            {/* 摘要（超 3 行折叠） */}
            <p className={`text-sm text-muted leading-relaxed ${expanded ? '' : 'line-clamp-3'}`}>
              {memory.summary}
            </p>
            {memory.summary.length > 100 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-accent mt-1"
              >
                {expanded ? '收起' : '展开'}
              </button>
            )}

            {/* 原话引用（默认折叠） */}
            {memory.source_quote && (
              <div className="mt-2">
                {quoteExpanded ? (
                  <div className="border-l-2 border-memory pl-3 text-xs text-muted italic leading-relaxed">
                    “{memory.source_quote}”
                    <button onClick={() => setQuoteExpanded(false)} className="ml-2 text-accent not-italic">收起</button>
                  </div>
                ) : (
                  <button onClick={() => setQuoteExpanded(true)} className="text-xs text-memory">
                    查看原话
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 操作按钮：默认弱化，hover 卡片时浮现，移动端始终可见 */}
          <div className="flex gap-3 shrink-0 opacity-40 transition-opacity duration-small group-hover/card:opacity-100">
            <button
              onClick={() => setEditOpen(true)}
              className="text-muted hover:text-text transition-colors"
              aria-label="编辑记忆"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
            <button
              onClick={() => setDeleteOpen(true)}
              className="text-muted hover:text-danger transition-colors"
              aria-label="删除记忆"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 编辑 Sheet */}
      <EditSheet
        memory={memory}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={(title, summary) => onUpdated(memory.id, title, summary)}
      />

      {/* 删除确认 Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-raised border-border text-text max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-text">删除这段记忆？</DialogTitle>
            <DialogDescription className="text-muted">
              小梦将永远忘记这件事，无法恢复。
            </DialogDescription>
          </DialogHeader>
          {deleteError && <p className="text-sm text-danger">{deleteError}</p>}
          <DialogFooter className="gap-2">
            <button
              onClick={() => setDeleteOpen(false)}
              disabled={isPending}
              className="corner-smooth flex-1 rounded-xl border border-border py-2.5 text-sm text-text hover:bg-raised transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleDelete}
              disabled={isPending}
              className="corner-smooth flex-1 rounded-xl bg-danger py-2.5 text-sm font-medium text-white disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {isPending ? '删除中…' : '确认删除'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

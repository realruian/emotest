'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import type { Memory } from '@/lib/types'
import { updateMemory } from '@/app/actions/memory'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface Props {
  memory: Memory
  open: boolean
  onOpenChange: (open: boolean) => void
  /* 保存成功后回传新值，让父组件本地更新对应记忆 */
  onSaved: (title: string, summary: string) => void
}

export function EditSheet({ memory, open, onOpenChange, onSaved }: Props) {
  const [title, setTitle] = useState(memory.title)
  const [summary, setSummary] = useState(memory.summary)
  const [isPending, startTransition] = useTransition()

  const canSave = title.trim().length > 0 && summary.trim().length > 0

  function handleSave() {
    startTransition(async () => {
      const trimmedTitle = title.trim()
      const trimmedSummary = summary.trim()
      try {
        await updateMemory(memory.id, trimmedTitle, trimmedSummary)
        toast.success('已保存')
        onOpenChange(false)
        onSaved(trimmedTitle, trimmedSummary)
      } catch {
        toast.error('保存失败，请重试')
      }
    })
  }

  /* 重置为原始值（关闭时调用） */
  function handleOpenChange(open: boolean) {
    if (!open) {
      setTitle(memory.title)
      setSummary(memory.summary)
    }
    onOpenChange(open)
  }

  const inputCls = 'corner-smooth w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all'

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="corner-smooth bg-raised border-border text-text rounded-t-2xl pb-8"
      >
        <SheetHeader className="mb-4">
          <SheetTitle className="text-text text-left">编辑记忆</SheetTitle>
        </SheetHeader>

        <div className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value.slice(0, 20))}
            placeholder="记忆标题"
            className={inputCls}
          />
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value.slice(0, 300))}
            placeholder="记忆内容"
            rows={4}
            className={`${inputCls} resize-none`}
          />
          <p className="text-right text-xs text-muted">{summary.length}/300</p>

          <div className="flex gap-3 pt-1">
            <button
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
              className="corner-smooth flex-1 rounded-xl border border-border py-3 text-sm text-muted hover:text-text transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={!canSave || isPending}
              className="corner-smooth flex-1 rounded-xl bg-accent py-3 text-sm font-medium text-surface disabled:opacity-40 hover:opacity-90 transition-opacity"
            >
              {isPending ? '保存中…' : '保存'}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

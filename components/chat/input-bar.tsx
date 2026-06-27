'use client'

import { useRef, type ChangeEvent, type FormEvent } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  input: string
  isLoading: boolean
  aiName: string
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}

export function InputBar({ input, isLoading, aiName, onChange, onSubmit }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function handleChange(e: ChangeEvent<HTMLTextAreaElement>) {
    onChange(e)
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault()
      if (input.trim()) {
        e.currentTarget.form?.requestSubmit()
      }
    }
  }

  const canSend = input.trim().length > 0 && !isLoading

  return (
    <form
      onSubmit={onSubmit}
      className="flex items-center gap-3 border-t border-border px-4 py-3"
    >
      {/* 左侧 + 圆形按钮（占位，暂无功能） */}
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-text/30 hover:text-text"
        tabIndex={-1}
        aria-hidden
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* 输入框 */}
      <div className="relative flex-1">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={`和${aiName}说点什么…`}
          maxLength={500}
          disabled={isLoading}
          rows={1}
          className={cn(
            'w-full resize-none rounded-2xl border border-border bg-raised px-4 py-2.5',
            'text-[15px] text-text placeholder:text-muted/60 leading-relaxed',
            'focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent/30',
            'disabled:opacity-40 transition-all duration-200',
            'max-h-[120px] overflow-y-auto',
          )}
        />
      </div>

      {/* 发送按钮（文字版，匹配截图） */}
      <button
        type="submit"
        disabled={!canSend}
        className={cn(
          'shrink-0 rounded-2xl px-4 py-2.5 text-sm font-medium transition-all duration-150',
          'bg-[#3D3D3D] text-white',
          canSend ? 'hover:opacity-85 active:scale-[0.97]' : 'opacity-35 cursor-not-allowed',
        )}
      >
        {isLoading ? (
          <span className="flex items-center gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-current animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        ) : (
          '发送'
        )}
      </button>
    </form>
  )
}

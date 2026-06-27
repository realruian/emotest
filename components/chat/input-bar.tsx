'use client'

import { useRef, useEffect, type ChangeEvent, type FormEvent } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  input: string
  isLoading: boolean
  aiName: string
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  /* 流式中点这个停止生成 */
  onStop?: () => void
}

export function InputBar({ input, isLoading, aiName, onChange, onSubmit, onStop }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  /* 挂载时初始化高度，避免 rows={1} 在各浏览器中的差异 */
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }, [])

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
      className="flex items-center gap-2.5 p-5 sm:p-6"
    >
      {/* + 圆形按钮：h-10=40px */}
      <button
        type="button"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-text/30 hover:text-text"
        tabIndex={-1}
        aria-hidden
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>

      {/* 输入框：flex-1 直接作为 flex 子元素，min-h-10 保证最小 40px，无 wrapper */}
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
          'flex-1 min-h-10 resize-none bg-black/5 px-4 py-2',
          'rounded-xl sm:rounded-2xl',
          'text-[15px] text-text placeholder:text-muted/70 leading-[1.6]',
          'focus:outline-none focus:ring-2 focus:ring-black/10',
          'disabled:opacity-40 transition-all duration-small ease-soft',
          'max-h-[120px] overflow-y-auto border-0',
        )}
      />

      {/* 发送/停止按钮：流式中变成停止；提交按钮和停止按钮分离避免 type 冲突 */}
      {isLoading && onStop ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="停止生成"
          className={cn(
            'flex h-10 shrink-0 items-center justify-center px-4 transition-all duration-micro ease-soft',
            'rounded-xl sm:rounded-2xl text-sm',
            'bg-[#3D3D3D] text-white hover:opacity-85 active:scale-[0.97]',
          )}
        >
          {/* 实心方块图标 + 文字 */}
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-current" />
            <span className="text-[13px]">停止</span>
          </span>
        </button>
      ) : (
        <button
          type="submit"
          disabled={!canSend}
          className={cn(
            'flex h-10 shrink-0 items-center px-4 font-medium transition-all duration-micro ease-soft',
            'rounded-xl sm:rounded-2xl text-sm',
            canSend
              ? 'bg-[#3D3D3D] text-white hover:opacity-85 active:scale-[0.97]'
              : 'bg-black/10 text-muted cursor-not-allowed',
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
      )}
    </form>
  )
}

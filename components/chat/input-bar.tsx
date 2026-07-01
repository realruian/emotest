'use client'

import { useRef, type ChangeEvent, type FormEvent } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  input: string
  isLoading: boolean
  aiName: string
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  /* 加号入口：本地选择图片并交给上层决定如何展示/上传 */
  onImageUpload?: (file: File) => void
}

export function InputBar({
  input,
  isLoading,
  aiName,
  onChange,
  onSubmit,
  onImageUpload,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault()
      if (input.trim()) {
        e.currentTarget.form?.requestSubmit()
      }
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      onImageUpload?.(file)
    }
    e.target.value = ''
  }

  const canSend = input.trim().length > 0 && !isLoading

  return (
    <form
      onSubmit={onSubmit}
      className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.375rem] items-end gap-2 border-t border-white/35 bg-white/40 px-3 py-2.5 backdrop-blur-[28px] supports-[backdrop-filter]:bg-white/35"
    >
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        aria-label="上传图片"
        title="上传图片"
        disabled={isLoading}
        className={cn(
          'corner-smooth flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-text transition-all duration-micro ease-soft',
          'hover:bg-white/35 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40',
        )}
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        tabIndex={-1}
      />

      {/* 输入框：固定单行高度 h-10，长内容内部水平滚动，不自动撑高 */}
      <div
        className={cn(
          'corner-smooth grid min-h-10 items-center rounded-[1.25rem] bg-white/60 px-3 ring-1 ring-inset ring-black/6 backdrop-blur-[18px]',
          'shadow-[0_1px_2px_rgba(61,62,76,0.04),inset_0_1px_0_rgba(255,255,255,0.68)]',
        )}
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={onChange}
          onKeyDown={handleKeyDown}
          placeholder={`和${aiName}说点什么…`}
          maxLength={500}
          disabled={isLoading}
          rows={1}
          className={cn(
            'h-6 max-h-[5.375rem] resize-none overflow-y-auto bg-transparent py-0',
            'text-[15px] leading-6 text-text placeholder:text-muted/70',
            'focus:outline-none disabled:opacity-40',
          )}
        />
      </div>

      <button
        type="submit"
        disabled={!canSend}
        className={cn(
          'flex h-10 shrink-0 items-center justify-center px-3 font-medium transition-all duration-micro ease-soft',
          'corner-smooth rounded-[1.25rem] text-sm',
          canSend
            ? 'bg-cta text-white shadow-[0_8px_18px_rgba(61,62,76,0.22),0_0_18px_rgba(155,142,196,0.18),inset_0_1px_0_rgba(255,255,255,0.26)] hover:opacity-85 active:scale-[0.97]'
            : 'cursor-not-allowed bg-black/10 text-muted shadow-none',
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

'use client'

import { useRef, type ChangeEvent, type FormEvent } from 'react'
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
      {/* 输入框：固定单行高度 h-10，长内容内部水平滚动，不自动撑高 */}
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
          /* 半透白磨砂底，与右上角清除按钮同款质感 */
          'flex-1 h-10 resize-none bg-white/40 border border-border px-4 py-2',
          'rounded-full',
          'text-[15px] text-text placeholder:text-muted/70 leading-[1.5]',
          'focus:outline-none focus:bg-white/55',
          'disabled:opacity-40 transition-all duration-small ease-soft',
          'overflow-y-auto',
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
            'rounded-full text-sm',
            'bg-cta text-white hover:opacity-85 active:scale-[0.97]',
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
            'rounded-full text-sm',
            canSend
              ? 'bg-cta text-white hover:opacity-85 active:scale-[0.97]'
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

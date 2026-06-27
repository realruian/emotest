'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

type Step = 'auth' | 'onboarding-ai-name' | 'onboarding-user-name'
type Mode = 'signin' | 'signup'

export function AuthForm() {
  const router = useRouter()
  const supabase = createClient()
  const searchParams = useSearchParams()

  /* 由 URL ?mode= 决定初始表单模式：落地页"免费开始"按钮带 mode=signup 直接进注册 */
  const initialMode: Mode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin'
  const [mode, setMode] = useState<Mode>(initialMode)
  const [step, setStep] = useState<Step>('auth')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [aiName, setAiName] = useState('')
  const [nickname, setNickname] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /* ── 登录 ── */
  async function handleSignIn() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message === 'Invalid login credentials' ? '邮箱或密码不正确' : error.message)
      setLoading(false)
      return
    }
    router.push('/chat')
    router.refresh()
  }

  /* ── 注册 → 进入引导流程 ── */
  async function handleSignUp() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(error.message.includes('already registered') ? '该邮箱已注册，请直接登录' : error.message)
      setLoading(false)
      return
    }
    setLoading(false)
    setStep('onboarding-ai-name')
  }

  /* ── 引导：保存配置并跳转 ── */
  async function handleOnboardingFinish() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth'); return }

    await supabase.from('user_profiles').upsert({
      id: user.id,
      ai_name: aiName.trim() || '小敏',
      nickname: nickname.trim() || null,
    })

    router.push('/chat')
    router.refresh()
  }

  /* ── 渲染：注册/登录表单 ── */
  if (step === 'auth') {
    return (
      <div className="w-full">
        {/* 品牌区域 */}
        <div className="mb-10 text-center">
          {/* 装饰性圆点 */}
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 ring-1 ring-accent/20">
            <span className="text-xl">✦</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
            EMOTEST
          </h1>
          <p className="mt-2 text-sm text-muted" style={{ textWrap: 'balance' }}>
            你的 AI 情感陪伴
          </p>
        </div>

        <div className="space-y-3">
          <input
            type="email"
            placeholder="邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
          <input
            type="password"
            placeholder="密码（至少 6 位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (mode === 'signin' ? handleSignIn() : handleSignUp())}
            className={inputCls}
          />

          {error && (
            <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            onClick={mode === 'signin' ? handleSignIn : handleSignUp}
            disabled={loading || !email || password.length < 6}
            className={btnPrimary}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <LoadingDots />
              </span>
            ) : (
              mode === 'signin' ? '登录' : '注册'
            )}
          </button>

          <button
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null) }}
            className="w-full py-2 text-center text-sm text-muted transition-colors hover:text-text"
          >
            {mode === 'signin' ? '没有账号？注册' : '已有账号？登录'}
          </button>
        </div>
      </div>
    )
  }

  /* ── 渲染：引导 Step 1 — AI 名字 ── */
  if (step === 'onboarding-ai-name') {
    return (
      <div className="w-full text-center">
        <StepIndicator current={1} total={2} />
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
          你想叫 ta 什么？
        </h2>
        <p className="mb-8 text-sm text-muted" style={{ textWrap: 'balance' }}>
          给你的 AI 陪伴起一个名字
        </p>
        <input
          placeholder="小敏"
          value={aiName}
          onChange={(e) => setAiName(e.target.value.slice(0, 10))}
          onKeyDown={(e) => e.key === 'Enter' && setStep('onboarding-user-name')}
          className={cn(inputCls, 'text-center text-lg')}
          autoFocus
        />
        <div className="mt-6 space-y-3">
          <button
            onClick={() => setStep('onboarding-user-name')}
            className={btnPrimary}
          >
            下一步
          </button>
          <button
            onClick={() => { setAiName('小敏'); setStep('onboarding-user-name') }}
            className="w-full py-2 text-sm text-muted transition-colors hover:text-text"
          >
            用默认名"小敏"
          </button>
        </div>
      </div>
    )
  }

  /* ── 渲染：引导 Step 2 — 用户昵称 ── */
  return (
    <div className="w-full text-center">
      <StepIndicator current={2} total={2} />
      <h2 className="mb-2 text-xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
        {aiName.trim() || '小敏'} 要怎么称呼你？
      </h2>
      <p className="mb-8 text-sm text-muted" style={{ textWrap: 'balance' }}>
        告诉 ta 你的名字
      </p>
      <input
        placeholder="你的昵称"
        value={nickname}
        onChange={(e) => setNickname(e.target.value.slice(0, 10))}
        onKeyDown={(e) => e.key === 'Enter' && handleOnboardingFinish()}
        className={cn(inputCls, 'text-center text-lg')}
        autoFocus
      />
      <div className="mt-6 space-y-3">
        <button
          onClick={handleOnboardingFinish}
          disabled={loading}
          className={btnPrimary}
        >
          {loading ? <LoadingDots /> : '开始聊天'}
        </button>
        <button
          onClick={() => { setNickname(''); handleOnboardingFinish() }}
          className="w-full py-2 text-sm text-muted transition-colors hover:text-text"
        >
          不想说
        </button>
      </div>
    </div>
  )
}

/* ── 步骤指示器 ── */
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="mb-8 flex items-center justify-center gap-2">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 rounded-full transition-all duration-small',
            i + 1 === current ? 'w-6 bg-accent' : i + 1 < current ? 'w-4 bg-accent/40' : 'w-4 bg-border'
          )}
        />
      ))}
    </div>
  )
}

/* ── 小型加载点 ── */
function LoadingDots() {
  return (
    <span className="flex items-center justify-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-current animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  )
}

/* ── 样式常量 ── */
const inputCls =
  'w-full rounded-xl border border-border bg-raised px-4 py-3 text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all duration-small'

const btnPrimary =
  'w-full rounded-xl bg-accent px-4 py-3 font-medium text-surface transition-all duration-micro disabled:opacity-40 hover:opacity-90 active:scale-[0.98]'

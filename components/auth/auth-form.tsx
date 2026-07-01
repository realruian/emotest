'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { synthesizeAboutMe } from '@/app/actions/profile'
import { cn } from '@/lib/utils'

type Step = 'auth' | 'onboarding-ai-name' | 'onboarding-user-name' | 'onboarding-about'
type Mode = 'signin' | 'signup'

const ONBOARDING_TOTAL = 3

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
  /* 第 3 步「关于你」的 3 个轻量问题，都可空。提交时由 AI 合成 about_me */
  const [aboutIdentity, setAboutIdentity] = useState('')
  const [aboutHobby, setAboutHobby] = useState('')
  const [aboutRecent, setAboutRecent] = useState('')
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

  /* ── 注册 → 进入引导流程 ──
     关键：Supabase 启用"Confirm email"时 signUp 返回 session=null，
     此时立刻进入 onboarding 会因为没 session 而被 RLS 拒，按钮卡死。
     必须先检 session，没拿到就提示用户去邮箱确认，回来直接登录。 */
  async function handleSignUp() {
    setLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setError(error.message.includes('already registered') ? '该邮箱已注册，请直接登录' : error.message)
        return
      }
      if (!data.session) {
        /* 邮箱确认模式：让用户去邮箱点链接，回来切到登录 mode */
        setError('注册成功！请前往邮箱点击确认链接，确认后回来登录即可。')
        setMode('signin')
        return
      }
      setStep('onboarding-ai-name')
    } catch (e) {
      console.error('[handleSignUp] 异常:', e)
      setError('注册失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  /* ── 引导：保存 ai_name + nickname，进入「关于你」step 3 ──
     全段 try/finally 包稳，保证按钮不会因为任何异常永远转圈。 */
  async function saveNameAndProceedToAbout() {
    setLoading(true)
    setError(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        /* 登录状态丢失（cookie 过期 / 邮箱未确认等）—— 不再静默 redirect，
           显式告诉用户原因，让 ta 重新登录而不是"按钮转圈不动" */
        setError('登录状态丢失，请重新登录后再继续设置。')
        setStep('auth')
        setMode('signin')
        return
      }
      const { error: upsertErr } = await supabase.from('user_profiles').upsert({
        id: user.id,
        ai_name: aiName.trim() || '小梦',
        nickname: nickname.trim() || null,
      })
      if (upsertErr) {
        setError('保存失败：' + upsertErr.message)
        return
      }
      setStep('onboarding-about')
    } catch (e) {
      console.error('[saveNameAndProceedToAbout] 异常:', e)
      setError('保存失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  /* ── 引导 step 3：调 AI 合成 about_me，再跳转 ──
     即使合成失败也允许进入聊天（about_me 可在设置里补）；用 finally 保证 loading 复位。 */
  async function handleAboutFinish(skip: boolean) {
    setLoading(true)
    setError(null)
    try {
      if (!skip) {
        try {
          await synthesizeAboutMe({
            identity: aboutIdentity,
            hobby: aboutHobby,
            recent: aboutRecent,
          })
        } catch (e) {
          /* AI 合成失败不阻塞进入聊天 */
          console.error('[onboarding] about_me 合成失败:', e)
        }
      }
      router.push('/chat')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  /* ── 渲染：注册/登录表单 ── */
  if (step === 'auth') {
    return (
      <div className="w-full">
        {/* 品牌区域 */}
        <div className="mb-10 text-center">
          {/* 装饰性圆点 */}
          <div className="corner-smooth mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 ring-1 ring-accent/20">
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
            <p className="corner-smooth rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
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
        <StepIndicator current={1} total={ONBOARDING_TOTAL} />
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
          你想叫 ta 什么？
        </h2>
        <p className="mb-8 text-sm text-muted" style={{ textWrap: 'balance' }}>
          给你的 AI 陪伴起一个名字
        </p>
        <input
          placeholder="小梦"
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
            onClick={() => { setAiName('小梦'); setStep('onboarding-user-name') }}
            className="w-full py-2 text-sm text-muted transition-colors hover:text-text"
          >
            用默认名“小梦”
          </button>
        </div>
      </div>
    )
  }

  /* ── 渲染：引导 Step 2 — 用户昵称 ── */
  if (step === 'onboarding-user-name') {
    return (
      <div className="w-full text-center">
        <StepIndicator current={2} total={ONBOARDING_TOTAL} />
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
          {aiName.trim() || '小梦'} 要怎么称呼你？
        </h2>
        <p className="mb-8 text-sm text-muted" style={{ textWrap: 'balance' }}>
          告诉 ta 你的名字
        </p>
        <input
          placeholder="你的昵称"
          value={nickname}
          onChange={(e) => setNickname(e.target.value.slice(0, 10))}
          onKeyDown={(e) => e.key === 'Enter' && saveNameAndProceedToAbout()}
          className={cn(inputCls, 'text-center text-lg')}
          autoFocus
        />
        {error && (
          <p className="corner-smooth mt-4 rounded-xl bg-danger/10 px-3 py-2 text-left text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 space-y-3">
          <button
            onClick={saveNameAndProceedToAbout}
            disabled={loading}
            className={btnPrimary}
          >
            {loading ? <LoadingDots /> : '下一步'}
          </button>
          <button
            onClick={() => { setNickname(''); saveNameAndProceedToAbout() }}
            disabled={loading}
            className="w-full py-2 text-sm text-muted transition-colors hover:text-text disabled:opacity-50"
          >
            不想说
          </button>
        </div>
      </div>
    )
  }

  /* ── 渲染：引导 Step 3 — 让 ta 多了解你（3 个轻量问题 → AI 合成 about_me）── */
  return (
    <div className="w-full">
      <StepIndicator current={3} total={ONBOARDING_TOTAL} />
      <div className="mb-6 text-center">
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-text" style={{ textWrap: 'balance' }}>
          想让 {aiName.trim() || '小梦'} 多了解你一点吗？
        </h2>
        <p className="text-sm text-muted" style={{ textWrap: 'balance' }}>
          一两句就够，可以全部跳过
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs text-muted">你是做什么的？</label>
          <input
            placeholder="例如：产品经理 / 大三学生 / 自由插画师"
            value={aboutIdentity}
            onChange={(e) => setAboutIdentity(e.target.value.slice(0, 80))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-muted">你喜欢什么？</label>
          <input
            placeholder="例如：看悬疑剧、撸猫、夜跑、做饭"
            value={aboutHobby}
            onChange={(e) => setAboutHobby(e.target.value.slice(0, 80))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-muted">最近在意 / 困扰你的一件事？</label>
          <input
            placeholder="例如：要去面试 / 跟室友闹了点别扭 / 想换工作"
            value={aboutRecent}
            onChange={(e) => setAboutRecent(e.target.value.slice(0, 120))}
            className={inputCls}
          />
        </div>
      </div>

      {error && (
        <p className="corner-smooth mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 space-y-3">
        <button
          onClick={() => handleAboutFinish(false)}
          disabled={loading}
          className={btnPrimary}
        >
          {loading ? <LoadingDots /> : '开始聊天'}
        </button>
        <button
          onClick={() => handleAboutFinish(true)}
          disabled={loading}
          className="w-full py-2 text-sm text-muted transition-colors hover:text-text disabled:opacity-50"
        >
          跳过，直接开始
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
            'corner-smooth h-1.5 rounded-full transition-all duration-small',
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
  'corner-smooth w-full rounded-xl border border-border bg-raised px-4 py-3 text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/40 transition-all duration-small'

const btnPrimary =
  'corner-smooth w-full rounded-xl bg-accent px-4 py-3 font-medium text-surface transition-all duration-micro disabled:opacity-40 hover:opacity-90 active:scale-[0.98]'

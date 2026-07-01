'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Switch } from '@/components/ui/switch'
import { PortalModal } from '@/components/ui/portal-modal'
import type { AiGender, AiPersona } from '@/lib/types'

const PERSONA_OPTIONS: Array<{ value: AiPersona; label: string; hint: string }> = [
  { value: 'gentle', label: '温柔', hint: '话尾留余、不堆表情' },
  { value: 'calm', label: '沉静', hint: '回复极简、像树洞' },
  { value: 'lively', label: '可爱', hint: '偶尔卖萌、不沉重' },
  { value: 'crisp', label: '干练', hint: '直接给建议、不绕弯' },
]

const GENDER_OPTIONS: Array<{ value: AiGender; label: string }> = [
  { value: 'unspecified', label: '不指定' },
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
]

interface Props {
  aiName: string
  nickname: string | null
  memoryEnabled: boolean
  aboutMe: string
  aiPersona: AiPersona
  aiGender: AiGender
  aiCustom: string
  email: string
}

export function SettingsClient({
  aiName: initialAiName,
  nickname: initialNickname,
  memoryEnabled: initialMemoryEnabled,
  aboutMe: initialAboutMe,
  aiPersona: initialAiPersona,
  aiGender: initialAiGender,
  aiCustom: initialAiCustom,
  email,
}: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [aiName, setAiName] = useState(initialAiName)
  const [memoryEnabled, setMemoryEnabled] = useState(initialMemoryEnabled)
  const [aboutMe, setAboutMe] = useState(initialAboutMe)
  const [aboutMeSaving, setAboutMeSaving] = useState(false)
  const aboutMeDirty = aboutMe !== initialAboutMe
  const [aiPersona, setAiPersona] = useState<AiPersona>(initialAiPersona)
  const [aiGender, setAiGender] = useState<AiGender>(initialAiGender)
  const [aiCustom, setAiCustom] = useState(initialAiCustom)
  const [aiCustomSaving, setAiCustomSaving] = useState(false)
  const aiCustomDirty = aiCustom !== initialAiCustom
  const [editingAiName, setEditingAiName] = useState(false)
  const [saving, setSaving] = useState(false)
  const [nickname, setNickname] = useState(initialNickname ?? '')
  const [editingNickname, setEditingNickname] = useState(false)
  const [savingNickname, setSavingNickname] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteEmail, setDeleteEmail] = useState('')
  const [isPending, startTransition] = useTransition()

  async function changeGender(next: AiGender) {
    if (next === aiGender) return
    const prev = aiGender
    setAiGender(next)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, ai_gender: next },
          { onConflict: 'id' },
        )
        .select('ai_gender')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      router.refresh()
    } catch (e) {
      console.error('[changeGender] 失败:', e)
      setAiGender(prev)
      toast.error('保存失败')
    }
  }

  async function saveAiCustom() {
    setAiCustomSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const trimmed = aiCustom.trim()
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, ai_custom_prompt: trimmed },
          { onConflict: 'id' },
        )
        .select('ai_custom_prompt')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      toast.success('已保存')
      router.refresh()
    } catch (e) {
      console.error('[saveAiCustom] 失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setAiCustomSaving(false)
    }
  }

  async function saveNickname() {
    if (!nickname.trim()) return
    setSavingNickname(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, nickname: nickname.trim() },
          { onConflict: 'id' },
        )
        .select('nickname')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      toast.success('已保存')
      setEditingNickname(false)
      router.refresh()
    } catch (e) {
      console.error('[saveNickname] 失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setSavingNickname(false)
    }
  }

  async function changePersona(next: AiPersona) {
    if (next === aiPersona) return
    const prev = aiPersona
    setAiPersona(next) /* 乐观更新 */
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, ai_persona: next },
          { onConflict: 'id' },
        )
        .select('ai_persona')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      router.refresh()
    } catch (e) {
      console.error('[changePersona] 失败:', e)
      setAiPersona(prev)
      toast.error('保存失败')
    }
  }

  async function saveAboutMe() {
    setAboutMeSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const trimmed = aboutMe.trim()
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, about_me: trimmed },
          { onConflict: 'id' },
        )
        .select('about_me')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      toast.success('已保存')
      router.refresh()
    } catch (e) {
      console.error('[saveAboutMe] 失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setAboutMeSaving(false)
    }
  }

  async function saveAiName() {
    if (!aiName.trim()) return
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      /* 用 upsert：行不存在时 insert，行存在时 update。
         select() 是为了真正验证写入成功——单纯 update 命中 0 行不会报错 */
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, ai_name: aiName.trim() },
          { onConflict: 'id' },
        )
        .select('ai_name')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
      toast.success('已保存')
      setEditingAiName(false)
      router.refresh()
    } catch (e) {
      console.error('[saveAiName] 失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  async function toggleMemory(enabled: boolean) {
    /* 乐观更新 UI，失败时回滚 */
    setMemoryEnabled(enabled)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('no-user')
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert(
          { id: user.id, memory_enabled: enabled },
          { onConflict: 'id' },
        )
        .select('memory_enabled')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('no-row-affected')
    } catch (e) {
      console.error('[toggleMemory] 失败:', e)
      setMemoryEnabled(!enabled)
      toast.error('保存失败')
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/auth')
    router.refresh()
  }

  function handleDeleteAccount() {
    if (deleteEmail !== email) return
    startTransition(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase.from('memories').delete().eq('user_id', user.id)
      await supabase.from('messages').delete().eq('user_id', user.id)
      await supabase.from('user_profiles').delete().eq('id', user.id)
      await supabase.auth.signOut()
      router.push('/auth')
    })
  }

  /* 沿用记忆档案的磨砂玻璃小卡片语言，统一视觉 */
  const sectionCls = 'corner-smooth divide-y divide-black/5 rounded-2xl bg-white/50 backdrop-blur-sm ring-1 ring-inset ring-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)] overflow-hidden'
  const rowCls = 'flex items-center justify-between px-5 py-4'
  const labelCls = 'text-sm text-text'
  const valueCls = 'text-sm text-muted'

  return (
    <div className="h-full overflow-y-auto">
      <header className="border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">设置</h1>
      </header>

      <div className="space-y-4 px-6 py-6">
        {/* 账号信息 */}
        <div className={sectionCls}>
          <div className={rowCls}>
            <span className={labelCls}>邮箱</span>
            <span className={valueCls}>{email.replace(/(.{2}).+(@.+)/, '$1****$2')}</span>
          </div>
          <div className={rowCls}>
            <span className={labelCls}>你的昵称</span>
            {editingNickname ? (
              <div className="flex items-center gap-2">
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.slice(0, 16))}
                  onKeyDown={(e) => e.key === 'Enter' && saveNickname()}
                  placeholder="想让 ta 怎么叫你？"
                  className="corner-smooth w-32 rounded-xl border border-border bg-surface px-2 py-1 text-sm text-text focus:outline-none focus:ring-1 focus:ring-accent/50"
                  autoFocus
                />
                <button
                  onClick={saveNickname}
                  disabled={savingNickname || !nickname.trim()}
                  className="text-xs text-accent disabled:opacity-40"
                >
                  {savingNickname ? '…' : '保存'}
                </button>
                <button
                  onClick={() => { setNickname(initialNickname ?? ''); setEditingNickname(false) }}
                  className="text-xs text-muted"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingNickname(true)}
                className="flex items-center gap-1 text-sm text-muted"
              >
                {initialNickname || '点击设置'}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* AI 设置 */}
        <div className={sectionCls}>
          <div className={rowCls}>
            <span className={labelCls}>AI 名字</span>
            {editingAiName ? (
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                  <input
                    value={aiName}
                    onChange={(e) => setAiName(e.target.value.slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && saveAiName()}
                    className="corner-smooth w-24 rounded-xl border border-border bg-surface px-2 py-1 text-sm text-text focus:outline-none focus:ring-1 focus:ring-accent/50"
                    autoFocus
                  />
                  <button onClick={saveAiName} disabled={saving} className="text-xs text-accent">
                    {saving ? '…' : '保存'}
                  </button>
                  <button onClick={() => { setAiName(initialAiName); setEditingAiName(false) }} className="text-xs text-muted">
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setEditingAiName(true)} className="flex items-center gap-1 text-sm text-muted">
                {aiName}
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* 关于你：用户自我描述，注入 system prompt 让 AI 始终知道 */}
        <div className={sectionCls}>
          <div className="px-5 py-4 space-y-3">
            <div>
              <span className={labelCls}>关于你</span>
              <p className="text-xs text-muted mt-0.5">
                告诉小梦一些关于你的事，ta 会记住并自然融入对话。
              </p>
            </div>
            <textarea
              value={aboutMe}
              onChange={(e) => setAboutMe(e.target.value.slice(0, 500))}
              placeholder="例如：我是产品经理，住上海，最近在做一个 AI 陪伴产品。喜欢猫，对甜食毫无抵抗力。"
              rows={4}
              className="corner-smooth w-full resize-none rounded-xl bg-white/60 px-3.5 py-2.5 text-[14px] text-text placeholder:text-muted/60 ring-1 ring-inset ring-black/[0.06] focus:outline-none focus:ring-2 focus:ring-cta/30 transition-all duration-small ease-soft"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted">{aboutMe.length}/500</span>
              <button
                onClick={saveAboutMe}
                disabled={!aboutMeDirty || aboutMeSaving}
                className="corner-smooth rounded-full bg-cta px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40 transition-opacity duration-micro hover:opacity-90"
              >
                {aboutMeSaving ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>

        {/* AI 人设：性别 + 基调 + 自定义补充 */}
        <div className={sectionCls}>
          <div className="px-5 py-4 space-y-5">
            <div>
              <span className={labelCls}>{aiName} 的人设</span>
              <p className="text-xs text-muted mt-0.5">
                决定 ta 是谁、说话的节奏和语气，随时可以换。
              </p>
            </div>

            {/* 性别 */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium tracking-[0.2em] text-text/45">性别</p>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map(({ value, label }) => {
                  const active = aiGender === value
                  return (
                    <button
                      key={value}
                      onClick={() => changeGender(value)}
                      className={`corner-smooth rounded-full px-4 py-1.5 text-sm transition-all duration-small ease-soft ${
                        active
                          ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                          : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 基调 */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium tracking-[0.2em] text-text/45">基调</p>
              <div className="flex flex-wrap gap-2">
                {PERSONA_OPTIONS.map(({ value, label, hint }) => {
                  const active = aiPersona === value
                  return (
                    <button
                      key={value}
                      onClick={() => changePersona(value)}
                      className={`corner-smooth flex flex-col items-start gap-0.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-small ease-soft ${
                        active
                          ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                          : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                      }`}
                    >
                      <span className="text-sm font-medium">{label}</span>
                      <span className={`text-[11px] ${active ? 'text-white/70' : 'text-muted'}`}>
                        {hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 自定义补充 */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium tracking-[0.2em] text-text/45">其他</p>
              <textarea
                value={aiCustom}
                onChange={(e) => setAiCustom(e.target.value.slice(0, 200))}
                placeholder='例如：喜欢叫我"宝贝"，不要叫"亲爱的"。'
                rows={2}
                className="corner-smooth w-full resize-none rounded-xl bg-white/60 px-3.5 py-2.5 text-[14px] text-text placeholder:text-muted/60 ring-1 ring-inset ring-black/[0.06] focus:outline-none focus:ring-2 focus:ring-cta/30 transition-all duration-small ease-soft"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted">{aiCustom.length}/200</span>
                <button
                  onClick={saveAiCustom}
                  disabled={!aiCustomDirty || aiCustomSaving}
                  className="corner-smooth rounded-full bg-cta px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40 transition-opacity duration-micro hover:opacity-90"
                >
                  {aiCustomSaving ? '保存中…' : '保存'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 记忆设置 */}
        <div className={sectionCls}>
          <div className={rowCls}>
            <div>
              <span className={labelCls}>允许自动记忆</span>
              <p className="text-xs text-muted mt-0.5">开启后，小梦会自动记录重要时刻</p>
            </div>
            <Switch checked={memoryEnabled} onCheckedChange={toggleMemory} />
          </div>
        </div>

        {/* 危险区 */}
        <div className={sectionCls}>
          <button onClick={handleSignOut} className={`${rowCls} w-full text-left`}>
            <span className="text-sm text-muted">退出登录</span>
          </button>
          <button onClick={() => setShowDeleteConfirm(true)} className={`${rowCls} w-full text-left`}>
            <span className="text-sm text-danger">删除账号</span>
          </button>
        </div>
      </div>


      {/* 删除账号确认弹层 */}
      <PortalModal
        open={showDeleteConfirm}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setShowDeleteConfirm(false)
            setDeleteEmail('')
          }
        }}
        closeOnBackdrop={false}
        labelledBy="delete-account-title"
        describedBy="delete-account-description"
        className="space-y-4"
      >
        <h2 id="delete-account-title" className="font-semibold text-text">删除账号？</h2>
        <p id="delete-account-description" className="text-sm text-muted">
          此操作不可恢复，包括所有聊天记录和记忆档案。请输入邮箱确认。
        </p>
        <input
          type="email"
          placeholder={email}
          value={deleteEmail}
          onChange={(e) => setDeleteEmail(e.target.value)}
          className="corner-smooth w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-danger/40"
        />
        <div className="flex gap-3">
          <button
            onClick={() => { setShowDeleteConfirm(false); setDeleteEmail('') }}
            className="corner-smooth flex-1 rounded-xl border border-border py-2.5 text-sm text-muted"
          >
            取消
          </button>
          <button
            onClick={handleDeleteAccount}
            disabled={deleteEmail !== email || isPending}
            className="corner-smooth flex-1 rounded-xl bg-danger py-2.5 text-sm font-medium text-white disabled:opacity-40"
          >
            {isPending ? '删除中…' : '确认删除'}
          </button>
        </div>
      </PortalModal>
    </div>
  )
}

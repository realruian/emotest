'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Switch } from '@/components/ui/switch'
import { PortalModal } from '@/components/ui/portal-modal'

interface Props {
  nickname: string | null
  memoryEnabled: boolean
  aboutMe: string
  email: string
}

export function SettingsClient({
  nickname: initialNickname,
  memoryEnabled: initialMemoryEnabled,
  aboutMe: initialAboutMe,
  email,
}: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [nickname, setNickname] = useState(initialNickname ?? '')
  const [editingNickname, setEditingNickname] = useState(false)
  const [savingNickname, setSavingNickname] = useState(false)
  const [aboutMe, setAboutMe] = useState(initialAboutMe)
  const [aboutMeSaving, setAboutMeSaving] = useState(false)
  const [memoryEnabled, setMemoryEnabled] = useState(initialMemoryEnabled)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteEmail, setDeleteEmail] = useState('')
  const [isPending, startTransition] = useTransition()

  const aboutMeDirty = aboutMe !== initialAboutMe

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

  async function toggleMemory(enabled: boolean) {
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
      await supabase.from('ai_characters').delete().eq('user_id', user.id)
      await supabase.from('user_profiles').delete().eq('id', user.id)
      await supabase.auth.signOut()
      router.push('/auth')
    })
  }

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
                  placeholder="想让大家怎么叫你？"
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
              </button>
            )}
          </div>
        </div>

        <div className={sectionCls}>
          <div className="space-y-3 px-5 py-4">
            <div>
              <span className={labelCls}>关于你</span>
              <p className="mt-0.5 text-xs text-muted">
                这些信息会作为所有角色认识你的基础。
              </p>
            </div>
            <textarea
              value={aboutMe}
              onChange={(e) => setAboutMe(e.target.value.slice(0, 500))}
              placeholder="例如：我是产品经理，住上海，最近在做一个 AI 陪伴产品。喜欢猫，对甜食毫无抵抗力。"
              rows={4}
              className="corner-smooth w-full resize-none rounded-xl bg-white/60 px-3.5 py-2.5 text-[14px] text-text placeholder:text-muted/60 ring-1 ring-inset ring-black/[0.06] transition-all duration-small ease-soft focus:outline-none focus:ring-2 focus:ring-cta/30"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted">{aboutMe.length}/500</span>
              <button
                onClick={saveAboutMe}
                disabled={!aboutMeDirty || aboutMeSaving}
                className="corner-smooth rounded-full bg-cta px-4 py-1.5 text-xs font-medium text-white transition-opacity duration-micro hover:opacity-90 disabled:opacity-40"
              >
                {aboutMeSaving ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>

        <div className={sectionCls}>
          <div className={rowCls}>
            <div>
              <span className={labelCls}>允许自动记忆</span>
              <p className="mt-0.5 text-xs text-muted">开启后，各角色会自动记录重要时刻</p>
            </div>
            <Switch checked={memoryEnabled} onCheckedChange={toggleMemory} />
          </div>
        </div>

        <div className={sectionCls}>
          <button onClick={handleSignOut} className={`${rowCls} w-full text-left`}>
            <span className="text-sm text-muted">退出登录</span>
          </button>
          <button onClick={() => setShowDeleteConfirm(true)} className={`${rowCls} w-full text-left`}>
            <span className="text-sm text-danger">删除账号</span>
          </button>
        </div>
      </div>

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
          此操作不可恢复，包括所有角色、聊天记录和记忆档案。请输入邮箱确认。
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

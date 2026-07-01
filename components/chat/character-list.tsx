'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Shuffle, Sparkles, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  createCharacter,
  deleteCharacter,
  getCharacterPreviews,
  updateCharacter,
} from '@/app/actions/characters'
import { PortalModal } from '@/components/ui/portal-modal'
import type { AiCharacter, AiGender, AiPersona } from '@/lib/types'
import {
  CHARACTER_PRESETS,
  createRandomCharacterInput,
  type CharacterInput,
} from '@/lib/characters'

const PERSONA_OPTIONS: Array<{ value: AiPersona; label: string; hint: string }> = [
  { value: 'gentle', label: '温柔', hint: '先接住情绪' },
  { value: 'calm', label: '沉静', hint: '安静少说' },
  { value: 'lively', label: '可爱', hint: '轻松一点' },
  { value: 'crisp', label: '干练', hint: '直接清楚' },
]

const GENDER_OPTIONS: Array<{ value: AiGender; label: string }> = [
  { value: 'unspecified', label: '不指定' },
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
]

export interface CharacterListItem {
  id: string
  name: string
  ai_persona: AiPersona
  ai_gender: AiGender
  ai_custom_prompt: string
  avatar_color: string
  last_message: string | null
  last_message_role: 'user' | 'assistant' | null
  last_message_at: string | null
}

const EMPTY_FORM: CharacterInput = {
  name: '',
  ai_persona: 'gentle',
  ai_gender: 'unspecified',
  ai_custom_prompt: '',
}

function initialOf(name: string): string {
  return name.trim().slice(0, 1) || '梦'
}

function formatTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)

  if (d >= today) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }
  if (d >= yesterday) return '昨天'
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

function previewOf(character: CharacterListItem): string {
  if (!character.last_message) return '还没有聊天，点进去说第一句话'
  const prefix = character.last_message_role === 'user' ? '你：' : ''
  return `${prefix}${character.last_message}`.replace(/\s+/g, ' ').slice(0, 48)
}

function pendingPreviewOf(character: CharacterListItem, previewLoaded: boolean): string {
  if (!previewLoaded && !character.last_message) return '正在同步最近消息…'
  return previewOf(character)
}

function toCharacterListItem(character: AiCharacter): CharacterListItem {
  return {
    id: character.id,
    name: character.name,
    ai_persona: character.ai_persona,
    ai_gender: character.ai_gender,
    ai_custom_prompt: character.ai_custom_prompt ?? '',
    avatar_color: character.avatar_color,
    last_message: null,
    last_message_role: null,
    last_message_at: null,
  }
}

export function CharacterList({ characters }: { characters: CharacterListItem[] }) {
  const router = useRouter()
  const [items, setItems] = useState(characters)
  const [previewById, setPreviewById] = useState<Record<string, {
    role: 'user' | 'assistant'
    content: string
    created_at: string
  }>>({})
  const [previewLoaded, setPreviewLoaded] = useState(characters.length === 0)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<CharacterInput>(EMPTY_FORM)
  const [draftMode, setDraftMode] = useState<string>('custom')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [saving, setSaving] = useState(false)

  const editingCharacter = useMemo(
    () => items.find((c) => c.id === editingId) ?? null,
    [items, editingId],
  )

  const characterIdKey = useMemo(() => items.map((c) => c.id).join(','), [items])

  const displayCharacters = useMemo(
    () => items.map((character) => {
      const preview = previewById[character.id]
      if (!preview) return character
      return {
        ...character,
        last_message: preview.content,
        last_message_role: preview.role,
        last_message_at: preview.created_at,
      }
    }),
    [items, previewById],
  )

  useEffect(() => {
    const ids = characterIdKey ? characterIdKey.split(',') : []
    if (ids.length === 0) {
      return
    }

    let cancelled = false
    getCharacterPreviews(ids)
      .then((previews) => {
        if (!cancelled) {
          setPreviewById(previews)
          setPreviewLoaded(true)
        }
      })
      .catch((e) => {
        console.error('[CharacterList] 同步最近消息失败:', e)
        if (!cancelled) setPreviewLoaded(true)
      })

    return () => {
      cancelled = true
    }
  }, [characterIdKey])

  function prefetchCharacter(id: string) {
    router.prefetch(`/chat/${id}`)
  }

  function openCreate() {
    setForm({ ...EMPTY_FORM, name: `小梦 ${items.length + 1}`.slice(0, 10) })
    setDraftMode('custom')
    setEditingId(null)
    setConfirmingDelete(false)
    setModal('create')
  }

  function openEdit(character: CharacterListItem) {
    setForm({
      name: character.name,
      ai_persona: character.ai_persona,
      ai_gender: character.ai_gender,
      ai_custom_prompt: character.ai_custom_prompt ?? '',
    })
    setDraftMode('custom')
    setEditingId(character.id)
    setConfirmingDelete(false)
    setModal('edit')
  }

  function closeModal() {
    if (saving) return
    resetModal()
  }

  function resetModal() {
    setModal(null)
    setEditingId(null)
    setConfirmingDelete(false)
    setDraftMode('custom')
    setForm(EMPTY_FORM)
  }

  function updateForm(patch: Partial<CharacterInput>) {
    setDraftMode('custom')
    setForm((prev) => ({ ...prev, ...patch }))
  }

  function applyCustomDraft() {
    setDraftMode('custom')
    setForm({ ...EMPTY_FORM, name: `小梦 ${items.length + 1}`.slice(0, 10) })
  }

  function applyRandomDraft() {
    setDraftMode('random')
    setForm(createRandomCharacterInput())
  }

  function applyPresetDraft(presetId: string) {
    const preset = CHARACTER_PRESETS.find((item) => item.id === presetId)
    if (!preset) return
    setDraftMode(preset.id)
    setForm(preset.input)
  }

  async function handleSave() {
    if (saving) return
    setSaving(true)
    try {
      if (modal === 'create') {
        const character = await createCharacter(form)
        setItems((prev) => [...prev, toCharacterListItem(character)])
        toast.success('角色已创建')
        resetModal()
        router.push(`/chat/${character.id}`)
        return
      }

      if (modal === 'edit' && editingId) {
        await updateCharacter(editingId, form)
        setItems((prev) => prev.map((character) => (
          character.id === editingId
            ? {
                ...character,
                name: form.name.trim().slice(0, 10) || '小梦',
                ai_persona: form.ai_persona,
                ai_gender: form.ai_gender,
                ai_custom_prompt: form.ai_custom_prompt.trim().slice(0, 300),
              }
            : character
        )))
        toast.success('已保存')
        resetModal()
      }
    } catch (e) {
      console.error('[CharacterList] 保存角色失败:', e)
      toast.error('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingId || saving) return
    setSaving(true)
    try {
      await deleteCharacter(editingId)
      setItems((prev) => prev.filter((character) => character.id !== editingId))
      toast.success('角色已删除')
      resetModal()
    } catch (e) {
      console.error('[CharacterList] 删除角色失败:', e)
      toast.error(e instanceof Error && e.message === 'last-character' ? '至少保留一个角色' : '删除失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      data-chat-shell
      className="relative flex h-full flex-col overflow-hidden bg-[linear-gradient(180deg,rgba(255,255,255,0.16),rgba(255,255,255,0.02)),rgba(238,238,238,0.18)]"
    >
      <header className="grid h-[66px] shrink-0 grid-cols-[3rem_minmax(0,1fr)_3rem] items-center border-b border-white/35 bg-white/35 px-3 backdrop-blur-[26px] supports-[backdrop-filter]:bg-white/30">
        <div />
        <div className="min-w-0 text-center leading-tight">
          <h1 className="truncate text-[16px] font-semibold text-text">聊天</h1>
          <p className="mt-1 truncate text-[11px] text-muted">选择一个角色继续说</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          aria-label="新建角色"
          title="新建角色"
          className="corner-smooth flex h-10 w-10 items-center justify-center rounded-[1.25rem] text-text transition-all duration-micro ease-soft hover:bg-white/35 active:scale-[0.97]"
        >
          <Plus size={22} strokeWidth={2.1} />
        </button>
      </header>

      <div
        className="chat-scroll flex-1 overflow-y-auto px-4 pb-4 pt-2"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0, black 20px, black calc(100% - 16px), transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0, black 20px, black calc(100% - 16px), transparent 100%)',
        }}
      >
        {displayCharacters.map((character) => (
          <div
            key={character.id}
            className="corner-smooth group flex min-h-[72px] items-center gap-3 rounded-[1.375rem] px-2.5 py-2 transition-colors duration-small hover:bg-white/35"
          >
            <Link
              href={`/chat/${character.id}`}
              onFocus={() => prefetchCharacter(character.id)}
              onMouseEnter={() => prefetchCharacter(character.id)}
              onTouchStart={() => prefetchCharacter(character.id)}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <div
                className="corner-smooth flex h-12 w-12 shrink-0 items-center justify-center rounded-[1.35rem] text-[18px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]"
                style={{ backgroundColor: character.avatar_color }}
              >
                {initialOf(character.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[15px] font-medium text-text">{character.name}</span>
                  <span className="shrink-0 text-[11px] text-muted">{formatTime(character.last_message_at)}</span>
                </div>
                <p className="mt-1 truncate text-[13px] text-muted">
                  {pendingPreviewOf(character, previewLoaded)}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => openEdit(character)}
              aria-label={`编辑${character.name}`}
              title="编辑角色"
              className="corner-smooth flex h-9 w-9 shrink-0 items-center justify-center rounded-[1.125rem] text-muted opacity-70 transition-all duration-micro hover:bg-white/45 hover:text-text group-hover:opacity-100"
            >
              <Pencil size={16} />
            </button>
          </div>
        ))}
      </div>

      <PortalModal
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) closeModal()
        }}
        closeOnBackdrop={!saving}
        labelledBy="character-modal-title"
        className="space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="character-modal-title" className="font-semibold text-text">
              {modal === 'create' ? '新建角色' : '编辑角色'}
            </h2>
            <p className="mt-1 text-sm text-muted">每个角色都有独立聊天记录和记忆。</p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="关闭"
            disabled={saving}
            className="corner-smooth flex h-8 w-8 items-center justify-center rounded-xl text-muted hover:bg-black/5"
          >
            <X size={17} />
          </button>
        </div>

        <div className="space-y-4">
          {modal === 'create' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-text/60">人设起点</p>
                <button
                  type="button"
                  onClick={applyRandomDraft}
                  className="corner-smooth inline-flex h-8 items-center gap-1.5 rounded-xl bg-white/65 px-3 text-xs font-medium text-text ring-1 ring-inset ring-black/[0.06] transition-colors hover:bg-white/90"
                >
                  <Shuffle size={13} />
                  随机
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={applyCustomDraft}
                  className={`corner-smooth flex min-h-[58px] flex-col items-start justify-center rounded-2xl px-3 py-2 text-left transition-all duration-small ${
                    draftMode === 'custom'
                      ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                      : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                  }`}
                >
                  <span className="text-sm font-medium">自定义</span>
                  <span className={`mt-0.5 text-[11px] ${draftMode === 'custom' ? 'text-white/70' : 'text-muted'}`}>
                    从空白开始
                  </span>
                </button>
                <button
                  type="button"
                  onClick={applyRandomDraft}
                  className={`corner-smooth flex min-h-[58px] flex-col items-start justify-center rounded-2xl px-3 py-2 text-left transition-all duration-small ${
                    draftMode === 'random'
                      ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                      : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                    <Sparkles size={13} />
                    随机
                  </span>
                  <span className={`mt-0.5 text-[11px] ${draftMode === 'random' ? 'text-white/70' : 'text-muted'}`}>
                    年龄、性别、籍贯
                  </span>
                </button>
                {CHARACTER_PRESETS.map((preset) => {
                  const active = draftMode === preset.id
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPresetDraft(preset.id)}
                      className={`corner-smooth flex min-h-[58px] flex-col items-start justify-center rounded-2xl px-3 py-2 text-left transition-all duration-small ${
                        active
                          ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                          : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                      }`}
                    >
                      <span className="text-sm font-medium">{preset.label}</span>
                      <span className={`mt-0.5 text-[11px] ${active ? 'text-white/70' : 'text-muted'}`}>
                        {preset.hint}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-text/60">名字</span>
            <input
              value={form.name}
              onChange={(e) => updateForm({ name: e.target.value.slice(0, 10) })}
              placeholder="例如：小梦"
              className="corner-smooth w-full rounded-xl bg-white/60 px-3.5 py-2.5 text-[14px] text-text placeholder:text-muted/60 ring-1 ring-inset ring-black/[0.06] transition-all duration-small focus:outline-none focus:ring-2 focus:ring-cta/30"
              autoFocus
            />
          </label>

          <div className="space-y-2">
            <p className="text-xs font-medium text-text/60">性别</p>
            <div className="flex flex-wrap gap-2">
              {GENDER_OPTIONS.map(({ value, label }) => {
                const active = form.ai_gender === value
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateForm({ ai_gender: value })}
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

          <div className="space-y-2">
            <p className="text-xs font-medium text-text/60">基调</p>
            <div className="grid grid-cols-2 gap-2">
              {PERSONA_OPTIONS.map(({ value, label, hint }) => {
                const active = form.ai_persona === value
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateForm({ ai_persona: value })}
                    className={`corner-smooth flex flex-col items-start gap-0.5 rounded-2xl px-4 py-2.5 text-left transition-all duration-small ease-soft ${
                      active
                        ? 'bg-cta text-white shadow-[0_4px_14px_rgba(61,62,76,0.18)]'
                        : 'bg-white/60 text-text ring-1 ring-inset ring-black/[0.06] hover:bg-white/85'
                    }`}
                  >
                    <span className="text-sm font-medium">{label}</span>
                    <span className={`text-[11px] ${active ? 'text-white/70' : 'text-muted'}`}>{hint}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-text/60">其他</span>
            <textarea
              value={form.ai_custom_prompt}
              onChange={(e) => updateForm({ ai_custom_prompt: e.target.value.slice(0, 300) })}
              placeholder={`例如：喜欢叫我"宝贝"，不要叫"亲爱的"。`}
              rows={3}
              className="corner-smooth w-full resize-none rounded-xl bg-white/60 px-3.5 py-2.5 text-[14px] text-text placeholder:text-muted/60 ring-1 ring-inset ring-black/[0.06] transition-all duration-small focus:outline-none focus:ring-2 focus:ring-cta/30"
            />
            <span className="block text-right text-[11px] text-muted">{form.ai_custom_prompt.length}/300</span>
          </label>
        </div>

        {confirmingDelete ? (
          <div className="space-y-3">
            <p className="text-sm text-danger">删除后，这个角色的聊天记录和记忆都会一起删除。</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={saving}
                className="corner-smooth flex-1 rounded-xl border border-border py-2.5 text-sm text-muted"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="corner-smooth flex-1 rounded-xl bg-danger py-2.5 text-sm font-medium text-white disabled:opacity-40"
              >
                {saving ? '删除中…' : '确认删除'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-3">
            {modal === 'edit' && editingCharacter && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={saving || items.length <= 1}
                className="corner-smooth flex h-11 w-11 items-center justify-center rounded-xl border border-danger/15 text-danger transition-colors hover:bg-danger/5 disabled:opacity-35"
                aria-label="删除角色"
                title="删除角色"
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !form.name.trim()}
              className="corner-smooth flex-1 rounded-xl bg-cta py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        )}
      </PortalModal>
    </div>
  )
}

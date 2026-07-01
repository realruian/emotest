import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { getOrCreateCharacters, isMissingAiCharactersTableError } from '@/lib/characters'
import { CharacterList, type CharacterListItem } from '@/components/chat/character-list'
import { isPhotoMetadataMessage } from '@/lib/ai/photo-context'
import type { AiCharacter, AiGender, AiPersona } from '@/lib/types'

export default async function ChatListPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  let characterRows: AiCharacter[]
  try {
    characterRows = await getOrCreateCharacters(supabase, user.id)
  } catch (error) {
    if (isMissingAiCharactersTableError(error)) {
      return <MigrationRequired />
    }
    throw error
  }

  const characterIds = characterRows.map((character) => character.id as string)
  const [{ data: recentMessages }, { data: pendingJobs }] = await Promise.all([
    characterIds.length > 0
      ? supabase
          .from('messages')
          .select('character_id, role, content, created_at')
          .eq('user_id', user.id)
          .in('character_id', characterIds)
          .order('created_at', { ascending: false })
          .limit(Math.max(characterIds.length * 8, 20))
      : Promise.resolve({ data: [] }),
    characterIds.length > 0
      ? supabase
          .from('chat_generation_jobs')
          .select('character_id, status, updated_at')
          .eq('user_id', user.id)
          .in('character_id', characterIds)
          .in('status', ['pending', 'running'])
          .order('updated_at', { ascending: false })
          .limit(characterIds.length)
      : Promise.resolve({ data: [] }),
  ])

  const previewByCharacterId = new Map<string, {
    role: 'user' | 'assistant'
    content: string
    created_at: string
  }>()
  for (const message of recentMessages ?? []) {
    const characterId = message.character_id as string | null
    const content = message.content as string
    if (!characterId || previewByCharacterId.has(characterId)) continue
    if (isPhotoMetadataMessage(content)) continue
    previewByCharacterId.set(characterId, {
      role: message.role as 'user' | 'assistant',
      content,
      created_at: message.created_at as string,
    })
  }

  const pendingCharacterIds = new Set(
    (pendingJobs ?? []).map((job) => job.character_id as string).filter(Boolean),
  )

  const items: CharacterListItem[] = characterRows.map((character) => {
    const preview = previewByCharacterId.get(character.id as string)
    return {
      id: character.id as string,
      name: character.name as string,
      ai_persona: (character.ai_persona as AiPersona) ?? 'gentle',
      ai_gender: (character.ai_gender as AiGender) ?? 'unspecified',
      ai_custom_prompt: (character.ai_custom_prompt as string | null) ?? '',
      avatar_color: (character.avatar_color as string | null) ?? '#9B8EC4',
      last_message: pendingCharacterIds.has(character.id as string)
        ? '正在回复…'
        : preview?.content ?? null,
      last_message_role: pendingCharacterIds.has(character.id as string)
        ? 'assistant'
        : preview?.role ?? null,
      last_message_at: preview?.created_at ?? null,
      preview_hydrated: true,
    }
  })

  return <CharacterList characters={items} previewsHydrated />
}

function MigrationRequired() {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">需要更新数据库</h1>
      </header>
      <div className="flex flex-1 flex-col justify-center px-6 py-8">
        <div className="corner-smooth rounded-2xl bg-white/50 p-5 ring-1 ring-inset ring-black/[0.04]">
          <p className="text-sm leading-7 text-text">
            多角色功能需要先在 Supabase 执行迁移脚本：
          </p>
          <code className="mt-3 block rounded-xl bg-black/[0.04] px-3 py-2 text-xs text-text">
            supabase-migration-ai-characters.sql
          </code>
          <p className="mt-3 text-xs leading-6 text-muted">
            执行后刷新页面，旧聊天和记忆会自动归到默认角色。
          </p>
        </div>
      </div>
    </div>
  )
}

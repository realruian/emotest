import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { getOrCreateCharacters, isMissingAiCharactersTableError } from '@/lib/characters'
import { CharacterList, type CharacterListItem } from '@/components/chat/character-list'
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

  const items: CharacterListItem[] = characterRows.map((character) => {
    return {
      id: character.id as string,
      name: character.name as string,
      ai_persona: (character.ai_persona as AiPersona) ?? 'gentle',
      ai_gender: (character.ai_gender as AiGender) ?? 'unspecified',
      ai_custom_prompt: (character.ai_custom_prompt as string | null) ?? '',
      avatar_color: (character.avatar_color as string | null) ?? '#9B8EC4',
      last_message: null,
      last_message_role: null,
      last_message_at: null,
    }
  })

  return <CharacterList characters={items} />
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

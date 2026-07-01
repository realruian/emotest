'use server'

import { getAuthUser } from '@/lib/supabase/server'
import { isPhotoMetadataMessage } from '@/lib/ai/photo-context'
import {
  pickAvatarColor,
  sanitizeCharacterInput,
  type CharacterInput,
} from '@/lib/characters'
import type { AiCharacter } from '@/lib/types'

export interface CharacterPreview {
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export async function getCharacterPreviews(characterIds: string[]): Promise<Record<string, CharacterPreview>> {
  const { supabase, user } = await getAuthUser()
  if (!user || characterIds.length === 0) return {}

  const uniqueIds = Array.from(new Set(characterIds)).slice(0, 50)
  const { data, error } = await supabase
    .from('messages')
    .select('character_id, role, content, created_at')
    .eq('user_id', user.id)
    .in('character_id', uniqueIds)
    .order('created_at', { ascending: false })
    .limit(Math.max(uniqueIds.length * 4, 20))

  if (error) {
    console.error('[getCharacterPreviews] 读取最近消息失败:', error)
    return {}
  }

  const previews: Record<string, CharacterPreview> = {}
  for (const msg of data ?? []) {
    const characterId = msg.character_id as string | null
    const content = msg.content as string
    if (isPhotoMetadataMessage(content)) continue
    if (characterId && !previews[characterId]) {
      previews[characterId] = {
        role: msg.role as 'user' | 'assistant',
        content,
        created_at: msg.created_at as string,
      }
    }
  }

  return previews
}

export async function createCharacter(input: CharacterInput): Promise<AiCharacter> {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const clean = sanitizeCharacterInput(input)

  const { count, error: countError } = await supabase
    .from('ai_characters')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)

  if (countError) throw new Error(countError.message)

  const sortOrder = count ?? 0
  const { data, error } = await supabase
    .from('ai_characters')
    .insert({
      user_id: user.id,
      ...clean,
      avatar_color: pickAvatarColor(sortOrder),
      is_default: sortOrder === 0,
      sort_order: sortOrder,
    })
    .select('*')
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'create-character-failed')
  }

  return data as AiCharacter
}

export async function updateCharacter(id: string, input: CharacterInput): Promise<void> {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const clean = sanitizeCharacterInput(input)
  const { error } = await supabase
    .from('ai_characters')
    .update({
      ...clean,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

export async function deleteCharacter(id: string): Promise<void> {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { data: characters, error: listError } = await supabase
    .from('ai_characters')
    .select('id, is_default, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (listError) throw new Error(listError.message)
  if (!characters || characters.length <= 1) {
    throw new Error('last-character')
  }

  const target = characters.find((c) => c.id === id)
  if (!target) throw new Error('not-found')

  const { error: deleteError } = await supabase
    .from('ai_characters')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (deleteError) throw new Error(deleteError.message)

  if (target.is_default) {
    const next = characters.find((c) => c.id !== id)
    if (next) {
      const { error: defaultError } = await supabase
        .from('ai_characters')
        .update({ is_default: true, updated_at: new Date().toISOString() })
        .eq('id', next.id)
        .eq('user_id', user.id)

      if (defaultError) throw new Error(defaultError.message)
    }
  }
}

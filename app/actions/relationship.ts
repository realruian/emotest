'use server'

import { recordRelationshipTurn } from '@/lib/relationship'
import { getAuthUser } from '@/lib/supabase/server'

export async function recordRelationshipInteraction(characterId: string, text: string) {
  const { supabase, user } = await getAuthUser()
  if (!user || !characterId || !text.trim()) return

  await recordRelationshipTurn(supabase, user.id, characterId, text.trim())
}

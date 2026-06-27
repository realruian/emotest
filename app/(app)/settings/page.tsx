import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import type { AiPersona } from '@/lib/types'
import { SettingsClient } from './settings-client'

export default async function SettingsPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('ai_name, nickname, memory_enabled, about_me, ai_persona')
    .eq('id', user.id)
    .single()

  return (
    <SettingsClient
      aiName={profile?.ai_name ?? '小敏'}
      nickname={profile?.nickname ?? null}
      memoryEnabled={profile?.memory_enabled ?? true}
      aboutMe={profile?.about_me ?? ''}
      aiPersona={(profile?.ai_persona as AiPersona) ?? 'gentle'}
      email={user.email ?? ''}
    />
  )
}

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SettingsClient } from './settings-client'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('ai_name, nickname, memory_enabled')
    .eq('id', user.id)
    .single()

  return (
    <SettingsClient
      aiName={profile?.ai_name ?? '小敏'}
      nickname={profile?.nickname ?? null}
      memoryEnabled={profile?.memory_enabled ?? true}
      email={user.email ?? ''}
    />
  )
}

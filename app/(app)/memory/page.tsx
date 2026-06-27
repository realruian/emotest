import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MemoryList } from '@/components/memory/memory-list'

export default async function MemoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('ai_name')
    .eq('id', user.id)
    .single()

  const PAGE_SIZE = 20

  const { data: memories, count } = await supabase
    .from('memories')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE)

  const total = count ?? 0

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">我们的记忆</h1>
        <span className="text-sm text-muted">
          {profile?.ai_name ?? '小敏'}记住了 {total} 件事
        </span>
      </header>
      <div className="flex-1 overflow-y-auto">
        <MemoryList
          initialMemories={memories ?? []}
          initialHasMore={(memories?.length ?? 0) >= PAGE_SIZE}
        />
      </div>
    </div>
  )
}

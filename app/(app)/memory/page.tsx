import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { MemoryList } from '@/components/memory/memory-list'
import { EmotionChart } from '@/components/memory/emotion-chart'

const PAGE_SIZE = 20

export default async function MemoryPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  /* profile 与 memories 查询并行发出 */
  const [
    { data: profile },
    { data: memories, count },
  ] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('ai_name')
      .eq('id', user.id)
      .single(),
    supabase
      .from('memories')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE),
  ])

  const total = count ?? 0

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">我们的记忆</h1>
        <span className="text-sm text-muted">
          {profile?.ai_name ?? '小梦'}记住了 {total} 件事
        </span>
      </header>
      <div className="flex-1 overflow-y-auto">
        {/* 情绪轨迹：30 天堆叠柱图，给"档案"加入自我反思价值 */}
        <div className="px-4 pt-5">
          <EmotionChart />
        </div>
        <MemoryList
          initialMemories={memories ?? []}
          initialHasMore={(memories?.length ?? 0) >= PAGE_SIZE}
        />
      </div>
    </div>
  )
}

import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { MemoryList } from '@/components/memory/memory-list'
import { EmotionChart } from '@/components/memory/emotion-chart'

const PAGE_SIZE = 20

export default async function MemoryPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  const { data: memories, count } = await supabase
    .from('memories')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE)

  const total = count ?? 0
  const listKey = `${total}:${memories?.[0]?.id ?? 'empty'}`

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">我们的记忆</h1>
        <span className="text-sm text-muted">
          所有角色记住了 {total} 件事
        </span>
      </header>
      <div className="flex-1 overflow-y-auto">
        {/* 情绪轨迹：30 天堆叠柱图，给"档案"加入自我反思价值 */}
        <div className="px-4 pt-5">
          <EmotionChart />
        </div>
        <MemoryList
          key={listKey}
          initialMemories={memories ?? []}
          initialHasMore={(memories?.length ?? 0) >= PAGE_SIZE}
        />
      </div>
    </div>
  )
}

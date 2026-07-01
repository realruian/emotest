import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { MemoryList, type MemoryBucket } from '@/components/memory/memory-list'
import { EmotionChart } from '@/components/memory/emotion-chart'
import type { Memory } from '@/lib/types'

const PAGE_SIZE = 20

export default async function MemoryPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  const { data: characters } = await supabase
    .from('ai_characters')
    .select('id, name, avatar_color')
    .eq('user_id', user.id)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  const characterRows = characters ?? []
  const memoryBuckets: MemoryBucket[] = await Promise.all(
    characterRows.map(async (character) => {
      const { data: memories, count } = await supabase
        .from('memories')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .eq('character_id', character.id)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE)

      return {
        character: {
          id: character.id as string,
          name: character.name as string,
          avatar_color: (character.avatar_color as string | null) ?? '#9B8EC4',
        },
        memories: (memories ?? []) as Memory[],
        total: count ?? 0,
        hasMore: (memories?.length ?? 0) >= PAGE_SIZE,
      }
    }),
  )

  const { data: unassignedMemories, count: unassignedCount } = await supabase
    .from('memories')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .is('character_id', null)
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE)

  if ((unassignedCount ?? 0) > 0) {
    memoryBuckets.push({
      character: null,
      memories: (unassignedMemories ?? []) as Memory[],
      total: unassignedCount ?? 0,
      hasMore: (unassignedMemories?.length ?? 0) >= PAGE_SIZE,
    })
  }

  const total = memoryBuckets.reduce((sum, bucket) => sum + bucket.total, 0)
  const listKey = memoryBuckets
    .map((bucket) => `${bucket.character?.id ?? 'unassigned'}:${bucket.total}:${bucket.memories[0]?.id ?? 'empty'}`)
    .join('|')

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-5">
        <h1 className="font-semibold text-text">我们的记忆</h1>
        <span className="text-sm text-muted">
          按角色分开记住 {total} 件事
        </span>
      </header>
      <div className="flex-1 overflow-y-auto">
        {/* 情绪轨迹：30 天堆叠柱图，给"档案"加入自我反思价值 */}
        <div className="px-4 pt-5">
          <EmotionChart />
        </div>
        <MemoryList
          key={listKey}
          initialBuckets={memoryBuckets}
        />
      </div>
    </div>
  )
}

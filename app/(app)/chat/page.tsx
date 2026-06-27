import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { ChatInterface } from '@/components/chat/chat-interface'

export default async function ChatPage() {
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  /* 三个查询彼此独立，并行发出以减少 RTT 累加 */
  const [
    { data: profile },
    { data: history },
    { data: memorySummary },
  ] = await Promise.all([
    /* 获取用户配置 */
    supabase
      .from('user_profiles')
      .select('nickname, ai_name')
      .eq('id', user.id)
      .single(),
    /* 获取最近 20 条历史消息（短期上下文） */
    supabase
      .from('messages')
      .select('role, content')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
    /* 拉记忆 id+title 用于显示「想起了·X」chip */
    supabase
      .from('memories')
      .select('id, title')
      .eq('user_id', user.id),
  ])

  const initialMessages = (history ?? [])
    .reverse()
    .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

  const memoryMap = Object.fromEntries(
    (memorySummary ?? []).map((m) => [m.id, m.title]),
  )

  return (
    <ChatInterface
      aiName={profile?.ai_name ?? '小敏'}
      userNickname={profile?.nickname ?? null}
      initialMessages={initialMessages}
      memoryMap={memoryMap}
    />
  )
}

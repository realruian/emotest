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
    /* 获取最近 20 条历史消息（短期上下文），带 created_at 用于分天分隔线 */
    supabase
      .from('messages')
      .select('role, content, created_at')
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
    .map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
      createdAt: m.created_at as string,
    }))

  /* AI 主动续话：上一次 AI 说话距今 > 24h，注入一条本地寒暄气泡（不写 DB） */
  const lastAssistant = [...initialMessages].reverse().find((m) => m.role === 'assistant')
  const sinceLastMs = lastAssistant
    ? Date.now() - new Date(lastAssistant.createdAt).getTime()
    : 0
  const needsGreeting = lastAssistant && sinceLastMs > 24 * 60 * 60 * 1000

  if (needsGreeting) {
    initialMessages.push({
      role: 'assistant',
      content: '好久不见。最近还好吗？',
      createdAt: new Date().toISOString(),
    })
  }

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

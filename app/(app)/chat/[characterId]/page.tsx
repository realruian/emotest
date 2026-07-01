import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { ChatInterface } from '@/components/chat/chat-interface'
import { getRelationshipState, relationshipWarmthFromState } from '@/lib/relationship'

interface Props {
  params: Promise<{ characterId: string }>
}

export default async function CharacterChatPage({ params }: Props) {
  const { characterId } = await params
  const { supabase, user } = await getCachedUser()
  if (!user) redirect('/auth')

  const [
    { data: character },
    { data: profile },
    { data: history },
  ] = await Promise.all([
    supabase
      .from('ai_characters')
      .select('id, name')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('user_profiles')
      .select('nickname')
      .eq('id', user.id)
      .single(),
    supabase
      .from('messages')
      .select('role, content, created_at')
      .eq('user_id', user.id)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  if (!character) redirect('/chat')

  const relationship = await getRelationshipState(supabase, user.id, characterId)

  const initialMessages = (history ?? [])
    .reverse()
    .map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content as string,
      createdAt: m.created_at as string,
    }))

  const lastAssistant = [...initialMessages].reverse().find((m) => m.role === 'assistant')
  const sinceLastMs = lastAssistant
    ? /* eslint-disable-next-line react-hooks/purity */
      Date.now() - new Date(lastAssistant.createdAt).getTime()
    : 0
  const needsGreeting = lastAssistant && sinceLastMs > 24 * 60 * 60 * 1000

  if (needsGreeting) {
    initialMessages.push({
      role: 'assistant',
      content: '好久不见。最近还好吗？',
      createdAt: new Date().toISOString(),
    })
  }

  return (
    <ChatInterface
      characterId={character.id as string}
      aiName={(character.name as string | null) ?? '小梦'}
      userNickname={profile?.nickname ?? null}
      initialMessages={initialMessages}
      memoryMap={{}}
      relationshipWarmth={relationshipWarmthFromState(relationship)}
    />
  )
}

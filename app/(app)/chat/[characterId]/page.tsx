import { redirect } from 'next/navigation'
import { getCachedUser } from '@/lib/supabase/server'
import { ChatInterface } from '@/components/chat/chat-interface'
import {
  isPhotoContextMessage,
  parsePhotoImageMessage,
  PHOTO_STORAGE_BUCKET,
} from '@/lib/ai/photo-context'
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
    { data: pendingJobs },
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
    supabase
      .from('chat_generation_jobs')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('character_id', characterId)
      .in('status', ['pending', 'running'])
      .order('created_at', { ascending: false })
      .limit(1),
  ])

  if (!character) redirect('/chat')

  const relationship = await getRelationshipState(supabase, user.id, characterId)

  const initialMessages: Array<{
    role: 'user' | 'assistant'
    content: string
    createdAt: string
  }> = []
  const initialLocalMessages: Array<{
    id: string
    role: 'user' | 'assistant'
    kind: 'text' | 'image'
    content: string
    imageUrl?: string
    fileName?: string
    createdAt: string | null
    afterMessageCount: number
  }> = []
  let visibleTextCount = 0

  for (const [index, message] of (history ?? []).reverse().entries()) {
    const content = message.content as string
    const createdAt = message.created_at as string
    const imageMessage = parsePhotoImageMessage(content)

    if (imageMessage) {
      const { data } = await supabase
        .storage
        .from(PHOTO_STORAGE_BUCKET)
        .createSignedUrl(imageMessage.path, 60 * 60)

      if (data?.signedUrl) {
        initialLocalMessages.push({
          id: `persisted-image-${createdAt}-${index}`,
          role: message.role as 'user' | 'assistant',
          kind: 'image',
          content: '',
          imageUrl: data.signedUrl,
          fileName: `${(character.name as string | null) ?? '小梦'}发来的照片`,
          createdAt,
          afterMessageCount: visibleTextCount,
        })
      }
      continue
    }

    initialMessages.push({
      role: message.role as 'user' | 'assistant',
      content,
      createdAt,
    })

    if (!isPhotoContextMessage(content)) {
      visibleTextCount += 1
    }
  }

  const lastAssistant = [...initialMessages]
    .reverse()
    .find((m) => m.role === 'assistant' && !isPhotoContextMessage(m.content))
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
      initialLocalMessages={initialLocalMessages}
      initialPendingJobId={(pendingJobs?.[0]?.id as string | undefined) ?? null}
      memoryMap={{}}
      relationshipWarmth={relationshipWarmthFromState(relationship)}
    />
  )
}

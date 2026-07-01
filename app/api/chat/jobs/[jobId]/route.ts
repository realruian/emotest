import { NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params
  const { supabase, user } = await getAuthUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: job, error } = await supabase
    .from('chat_generation_jobs')
    .select('id, status, error, assistant_message_id, updated_at')
    .eq('id', jobId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  let assistantMessage: {
    id: string
    content: string
    createdAt: string
  } | null = null

  if (job.assistant_message_id) {
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .select('id, content, created_at')
      .eq('id', job.assistant_message_id)
      .eq('user_id', user.id)
      .maybeSingle()

    if (messageError) {
      return NextResponse.json({ error: messageError.message }, { status: 500 })
    }

    if (message) {
      assistantMessage = {
        id: message.id as string,
        content: message.content as string,
        createdAt: message.created_at as string,
      }
    }
  }

  return NextResponse.json({
    jobId: job.id,
    status: job.status,
    error: job.error,
    updatedAt: job.updated_at,
    assistantMessage,
  })
}

import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { chatModel } from '@/lib/ai/model'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import { getAuthUser } from '@/lib/supabase/server'
import type { AiGender, AiPersona, Memory } from '@/lib/types'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  /* 用 getClaims() 本地验证 JWT，省一次远端 Auth 调用 */
  const { supabase, user } = await getAuthUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  /* ── 读取请求体（v7 发送 UIMessage[] 格式） ── */
  const { messages } = await req.json() as { messages: UIMessage[] }

  /*
   * profile 和 memories 查询并行，省一次串行 RTT。
   * memory_enabled 默认 true 的用户走这条更快；
   * 关闭记忆的用户会多发一次查询但拿到结果不用——数据量小、影响很小。
   */
  const [profileRes, memoriesRes] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('nickname, ai_name, memory_enabled, about_me, ai_persona, ai_gender, ai_custom_prompt')
      .eq('id', user.id)
      .single(),
    supabase
      .from('memories')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  const profile = profileRes.data
  const memories: Memory[] =
    profile?.memory_enabled !== false ? (memoriesRes.data ?? []) : []

  /* ── 保存最新用户消息到数据库 ── */
  const lastMsg = messages[messages.length - 1]
  if (lastMsg?.role === 'user') {
    const text = lastMsg.parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { type: 'text'; text: string }).text)
      .join('')
    if (text) {
      await supabase.from('messages').insert({ user_id: user.id, role: 'user', content: text })
    }
  }

  /* ── 转换为模型消息格式 ── */
  const modelMessages = await convertToModelMessages(messages)

  /* ── 流式调用 ── */
  const result = streamText({
    model: chatModel,
    system: buildSystemPrompt(
      memories,
      profile?.nickname ?? null,
      profile?.ai_name ?? '小敏',
      profile?.about_me ?? '',
      (profile?.ai_persona as AiPersona) ?? 'gentle',
      (profile?.ai_gender as AiGender) ?? 'unspecified',
      profile?.ai_custom_prompt ?? '',
    ),
    messages: modelMessages,
    async onFinish({ text }) {
      /* 流结束后保存 AI 回复 */
      await supabase.from('messages').insert({
        user_id: user.id,
        role: 'assistant',
        content: text,
      })
    },
  })

  return result.toTextStreamResponse()
}

import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { chatModel } from '@/lib/ai/model'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import { tagEmotionAsync } from '@/lib/ai/tag-emotion'
import { getRelationshipState, recordRelationshipTurn } from '@/lib/relationship'
import { getAuthUser } from '@/lib/supabase/server'
import type { AiGender, AiPersona } from '@/lib/types'

/*
 * 注入到 system prompt 的记忆条数上限。
 * 模型 prefill 阶段会读完整个 prompt，prompt 越长首 token 越慢；
 * 当用户长期使用、记忆累积到几百条后，全量注入会让 TTFT 持续恶化。
 * 取最近 N 条作为简单 cap；后续可换成语义相关度检索 top-N。
 */
const MAX_MEMORIES_FOR_PROMPT = 50

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  /* 用 getClaims() 本地验证 JWT，省一次远端 Auth 调用 */
  const { supabase, user } = await getAuthUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  /* ── 读取请求体（v7 发送 UIMessage[] 格式） ── */
  const { messages, characterId } = await req.json() as {
    messages: UIMessage[]
    characterId?: string
  }

  if (!characterId) {
    return new Response('Missing characterId', { status: 400 })
  }

  /*
   * profile 和角色查询并行。
   * 角色必须属于当前用户；校验通过后再读取该角色自己的记忆。
   */
  const [profileRes, characterRes] = await Promise.all([
    supabase
      .from('user_profiles')
      .select('nickname, memory_enabled, about_me')
      .eq('id', user.id)
      .single(),
    supabase
      .from('ai_characters')
      .select('id, name, ai_persona, ai_gender, ai_custom_prompt')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .single(),
  ])

  const profile = profileRes.data
  const character = characterRes.data

  if (characterRes.error || !character) {
    return new Response('Character not found', { status: 404 })
  }

  const [memoriesResult, relationship] = await Promise.all([
    supabase
      .from('memories')
      /* 只取 prompt 注入用得到的字段，省网络传输和反序列化 */
      .select('id, title, summary, memory_type')
      .eq('user_id', user.id)
      .eq('character_id', characterId)
      /*
       * 按重要性优先 + 近期优先取 N 条。
       * - 重要性 9-10 的核心事实即使较老也保留
       * - 同重要性下按时间倒序，让近期事件/状态优先
       * 配合 extractMemory 的阈值过滤，记忆质量更稳定。
       */
      .order('importance', { ascending: false })
      .order('created_at', { ascending: false })
      /* 取最重要的 N 条，避免 prompt 随记忆累积无限膨胀 */
      .limit(MAX_MEMORIES_FOR_PROMPT),
    getRelationshipState(supabase, user.id, characterId),
  ])

  const memories =
    profile?.memory_enabled !== false ? (memoriesResult.data ?? []) : []

  /*
   * 保存最新用户消息到数据库 —— fire and forget。
   * 这条 insert 跟 streamText 没有依赖关系（assistant 回复在 onFinish 里
   * 单独写入），不 await 就能省一次 Tokyo RTT，让 AI 首 token 早 100-200ms。
   * 失败仅记日志，不影响用户拿到回复。
   */
  const lastMsg = messages[messages.length - 1]
  let lastUserText = ''
  if (lastMsg?.role === 'user') {
    const text = lastMsg.parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { type: 'text'; text: string }).text)
      .join('')
    if (text) {
      lastUserText = text
      /*
       * insert 返回新行 id，方便后续异步打情绪标签。
       * 整条链路全部 fire-and-forget，不阻塞 streamText：
       *   1. insert → 拿 id
       *   2. tagEmotionAsync → 用 Kimi 判一下情绪 → update 同一条
       * 即使中间失败，emotion 留 null，长期情绪统计自然少一格，不影响功能。
       */
      supabase
        .from('messages')
        .insert({ user_id: user.id, character_id: characterId, role: 'user', content: text })
        .select('id')
        .single()
        .then(({ data, error }) => {
          if (error) {
            console.error('[chat] 保存用户消息失败:', error)
            return
          }
          if (data?.id) {
            tagEmotionAsync(supabase, data.id, text).catch((e) =>
              console.error('[chat] 情绪打标启动失败:', e),
            )
          }
        })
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
      (character as { name?: string }).name ?? '小梦',
      profile?.about_me ?? '',
      ((character as { ai_persona?: string }).ai_persona as AiPersona) ?? 'gentle',
      ((character as { ai_gender?: string }).ai_gender as AiGender) ?? 'unspecified',
      (character as { ai_custom_prompt?: string | null }).ai_custom_prompt ?? '',
      relationship,
    ),
    messages: modelMessages,
    async onFinish({ text }) {
      /* 流结束后保存 AI 回复 */
      await supabase.from('messages').insert({
        user_id: user.id,
        character_id: characterId,
        role: 'assistant',
        content: text,
      })
      if (lastUserText) {
        recordRelationshipTurn(supabase, user.id, characterId, lastUserText).catch((e) =>
          console.error('[chat] 关系温度更新失败:', e),
        )
      }
    },
  })

  return result.toTextStreamResponse()
}

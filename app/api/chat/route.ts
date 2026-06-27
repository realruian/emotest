import { streamText, convertToModelMessages, type UIMessage } from 'ai'
import { chatModel } from '@/lib/ai/model'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import { tagEmotionAsync } from '@/lib/ai/tag-emotion'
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
      /* 只取 prompt 注入用得到的字段，省网络传输和反序列化 */
      .select('id, title, summary, memory_type')
      .eq('user_id', user.id)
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
  ])

  const profile = profileRes.data
  const memories =
    profile?.memory_enabled !== false ? (memoriesRes.data ?? []) : []

  /*
   * 保存最新用户消息到数据库 —— fire and forget。
   * 这条 insert 跟 streamText 没有依赖关系（assistant 回复在 onFinish 里
   * 单独写入），不 await 就能省一次 Tokyo RTT，让 AI 首 token 早 100-200ms。
   * 失败仅记日志，不影响用户拿到回复。
   */
  const lastMsg = messages[messages.length - 1]
  if (lastMsg?.role === 'user') {
    const text = lastMsg.parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { type: 'text'; text: string }).text)
      .join('')
    if (text) {
      /*
       * insert 返回新行 id，方便后续异步打情绪标签。
       * 整条链路全部 fire-and-forget，不阻塞 streamText：
       *   1. insert → 拿 id
       *   2. tagEmotionAsync → 用 Kimi 判一下情绪 → update 同一条
       * 即使中间失败，emotion 留 null，长期情绪统计自然少一格，不影响功能。
       */
      supabase
        .from('messages')
        .insert({ user_id: user.id, role: 'user', content: text })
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

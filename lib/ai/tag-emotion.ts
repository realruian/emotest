import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from './model'
import type { SupabaseClient } from '@supabase/supabase-js'

/*
 * 单条用户消息的情绪打标。
 *
 * 用法：在 /api/chat 路由 insert 完用户消息后，fire-and-forget 调用本函数。
 * 不阻塞 streamText，不影响 TTFT。失败仅记日志（emotion 留 null，长期统计自然
 * 缺一格，不影响功能）。
 */

const EmotionSchema = z.object({
  emotion: z.enum(['happy', 'calm', 'sad', 'anxious', 'angry', 'neutral']),
})

const PROMPT = `判断下面这句用户消息的情绪倾向，从六个标签中选一个最匹配的：

- happy   开心、兴奋、得意、感激
- calm    平静、放松、满足、随意闲聊
- sad     难过、失落、低落、孤独
- anxious 焦虑、担心、紧张、不安
- angry   愤怒、烦躁、抱怨、不满
- neutral 没有明显情绪、纯事实陈述

只返回 JSON：{"emotion": "标签"}

用户消息：`

export async function tagEmotionAsync(
  supabase: SupabaseClient,
  messageId: string,
  content: string,
): Promise<void> {
  try {
    /* 过短的消息（"嗯"、"好"、单个表情）判 neutral，省一次 LLM 调用 */
    if (content.trim().length < 2) {
      await supabase.from('messages').update({ emotion: 'neutral' }).eq('id', messageId)
      return
    }

    const { object } = await generateObject({
      model: extractModel,
      schema: EmotionSchema,
      prompt: PROMPT + content,
    })

    const { error } = await supabase
      .from('messages')
      .update({ emotion: object.emotion })
      .eq('id', messageId)

    if (error) {
      console.error('[tagEmotion] 更新 DB 失败:', error)
    }
  } catch (e) {
    console.error('[tagEmotion] 打标异常:', e)
  }
}

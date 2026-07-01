'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from '@/lib/ai/model'
import { isPhotoMetadataMessage } from '@/lib/ai/photo-context'
import { buildExtractionPrompt } from '@/lib/ai/prompts'
import { getAuthUser } from '@/lib/supabase/server'

/* 记忆提炼结果 schema。
   - source_quote 允许 nullable：很多模型返回 null 而非省略，optional() 拒收会让整个 generateObject 抛错
   - title/summary 长度放宽：模型偶尔超出，太严会全链路失败
   - importance 1-10 评分，低于阈值丢弃，防止记忆膨胀污染 prompt
   - memory_type 三层分类，让 system prompt 注入时按 fact/event/state 分组 */
const MemorySchema = z.object({
  should_save: z.boolean(),
  title: z.string().max(50),
  summary: z.string().max(500),
  source_quote: z.string().max(200).nullable().optional(),
  memory_type: z.enum(['fact', 'event', 'state']),
  importance: z.number().int().min(1).max(10),
})

/* 重要性下限：低于这个分的记忆直接丢，避免每次发消息都把闲聊塞进 system prompt */
const IMPORTANCE_THRESHOLD = 4

/* 去重候选池上限：拉同 user 同 memory_type 的最近 N 条比对。
   30 条足够覆盖常规重复，再多会让 dedup 这次 generateObject 的 prompt 膨胀 + 模型容易选错。 */
const DEDUP_CANDIDATE_LIMIT = 30

/* 去重判断 schema：duplicate_id 命中即更新；merged_summary 是融合后的新摘要。
   两者都允许 null，方便模型在「不重复」时不强行编造。 */
const DedupSchema = z.object({
  duplicate_id: z.string().nullable(),
  merged_summary: z.string().max(500).nullable(),
})

export type ExtractMemoryResult =
  | { saved: true; title: string }
  | { saved: false; reason?: string }

export async function getMemoryTitleMap(characterId: string): Promise<Record<string, string>> {
  const { supabase, user } = await getAuthUser()
  if (!user) return {}

  const { data, error } = await supabase
    .from('memories')
    .select('id, title')
    .eq('user_id', user.id)
    .eq('character_id', characterId)

  if (error) {
    console.error('[getMemoryTitleMap] 读取记忆标题失败:', error)
    return {}
  }

  return Object.fromEntries((data ?? []).map((m) => [m.id, m.title]))
}

/**
 * 从最近 10 条消息中提炼记忆
 * 由 chat-interface.tsx 在 onFinish 时调用
 * 返回 saved 状态供前端显示「我记住了你说的话」反馈
 */
export async function extractMemory(characterId: string): Promise<ExtractMemoryResult> {
  try {
    const { supabase, user } = await getAuthUser()
    if (!user) {
      console.error('[extractMemory] 无登录用户')
      return { saved: false, reason: 'no-user' }
    }

    const { data: character } = await supabase
      .from('ai_characters')
      .select('id')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!character) {
      console.error('[extractMemory] 角色不存在或无权限')
      return { saved: false, reason: 'no-character' }
    }

    /* 取最近 10 条消息 */
    const { data: recentMessages, error: msgErr } = await supabase
      .from('messages')
      .select('role, content')
      .eq('user_id', user.id)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false })
      .limit(10)

    if (msgErr) {
      console.error('[extractMemory] 读取消息失败:', msgErr)
      return { saved: false, reason: 'read-fail' }
    }
    const visibleMessages = (recentMessages ?? [])
      .filter((m) => !isPhotoMetadataMessage(m.content as string))

    if (visibleMessages.length < 2) {
      console.log('[extractMemory] 消息不足，跳过', { count: visibleMessages.length })
      return { saved: false, reason: 'too-few-messages' }
    }

    const transcript = visibleMessages
      .reverse()
      .map((m) => `${m.role === 'user' ? '用户' : 'AI'}：${m.content}`)
      .join('\n')

    const { object } = await generateObject({
      model: extractModel,
      schema: MemorySchema,
      prompt: buildExtractionPrompt(transcript),
    })

    console.log('[extractMemory] 模型返回:', object)

    if (!object.should_save) {
      console.log('[extractMemory] 模型判定无需保存')
      return { saved: false, reason: 'should-not-save' }
    }

    /* 重要性过滤：低分内容不入库，避免长期累积污染 system prompt */
    if (object.importance < IMPORTANCE_THRESHOLD) {
      console.log('[extractMemory] 重要性低于阈值，跳过', {
        importance: object.importance,
        threshold: IMPORTANCE_THRESHOLD,
        title: object.title,
      })
      return { saved: false, reason: 'low-importance' }
    }

    /*
     * 去重 / 合并：
     * 拉同 user 同 memory_type 的候选池，让 Kimi 判定新记忆是否与某条重复。
     * 命中则 update 旧记忆（融合摘要 + 取较高 importance + 刷新 updated_at），
     * 不命中才 insert。
     * 候选为空（新用户首次记忆）直接跳过 dedup，省一次 AI 调用。
     */
    const { data: candidates } = await supabase
      .from('memories')
      .select('id, title, summary, importance')
      .eq('user_id', user.id)
      .eq('character_id', characterId)
      .eq('memory_type', object.memory_type)
      .order('importance', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(DEDUP_CANDIDATE_LIMIT)

    if (candidates && candidates.length > 0) {
      try {
        const candidateList = candidates
          .map((c, i) => `[${i + 1}] id=${c.id}\n   标题：${c.title}\n   摘要：${c.summary}`)
          .join('\n')

        const { object: dedup } = await generateObject({
          model: extractModel,
          schema: DedupSchema,
          prompt: `判断这条**新记忆**是否与下方任一条已有记忆讲的是**同一件事**。

新记忆：
标题：${object.title}
摘要：${object.summary}
类型：${object.memory_type}

已有记忆（同类型）：
${candidateList}

判断规则：
- 同一对象 + 同一事实/事件/状态 = 重复（例：「喜欢吃辣」vs「吃饭爱吃辣的」= 重复）
- 同一对象 + 不同侧面 = 不重复（例：「喜欢吃辣」vs「不喜欢香菜」= 不重复）
- 相似话题但不同对象 / 不同人 / 不同时间点 = 不重复
- 宁可漏判（误判不重复），不要错判（把不同事并成一条）

输出：
- 重复：duplicate_id 填那条的 id（必须精确照抄原 id），merged_summary 给出融合新旧信息的完整摘要（≤ 200 字）
- 不重复：duplicate_id = null, merged_summary = null`,
        })

        if (dedup.duplicate_id) {
          /* 防 hallucination：只接受真的在候选池里的 id */
          const target = candidates.find((c) => c.id === dedup.duplicate_id)
          if (target) {
            const mergedSummary = dedup.merged_summary?.trim() || target.summary
            const mergedImportance = Math.max(target.importance, object.importance)

            const { error: updateError } = await supabase
              .from('memories')
              .update({
                summary: mergedSummary,
                importance: mergedImportance,
                updated_at: new Date().toISOString(),
              })
              .eq('id', target.id)
              .eq('user_id', user.id)

            if (updateError) {
              console.error('[extractMemory] 合并更新失败，降级为 insert:', updateError)
              /* fallthrough 到下面的 insert */
            } else {
              console.log('[extractMemory] 命中已有记忆，已合并:', {
                target_id: target.id,
                target_title: target.title,
              })
              /* 合并不弹"我记住了你说的话" banner——避免给用户"我又记了一遍"的错觉 */
              return { saved: false, reason: 'merged' }
            }
          } else {
            console.warn('[extractMemory] dedup 返回了不在候选池的 id，忽略:', dedup.duplicate_id)
          }
        }
      } catch (e) {
        /* dedup 失败不阻塞主流程，继续走 insert——重复一次也比丢一次记忆好 */
        console.error('[extractMemory] dedup 调用失败，降级为 insert:', e)
      }
    }

    const { error: insertError } = await supabase.from('memories').insert({
      user_id: user.id,
      character_id: characterId,
      title: object.title,
      summary: object.summary,
      source_quote: object.source_quote ?? null,
      memory_type: object.memory_type,
      importance: object.importance,
    })

    if (insertError) {
      console.error('[extractMemory] 写入数据库失败:', insertError)
      return { saved: false, reason: 'insert-fail' }
    }

    console.log('[extractMemory] 已保存:', object.title)
    return { saved: true, title: object.title }
  } catch (e) {
    console.error('[extractMemory] 异常:', e)
    return { saved: false, reason: 'exception' }
  }
}

/* ── 记忆的 CRUD 操作（供记忆档案页调用） ── */

export async function updateMemory(id: string, title: string, summary: string) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('memories')
    .update({ title, summary, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)  /* 确保只能改自己的 */

  if (error) throw new Error(error.message)
}

/**
 * 分页加载更多记忆（用游标分页，避免 OFFSET 漂移）
 * @param beforeCreatedAt 已有列表末尾的 created_at，拉取比它更早的
 */
export async function loadMoreMemories(beforeCreatedAt: string, limit = 20, characterId?: string | null) {
  const { supabase, user } = await getAuthUser()
  if (!user) return []

  let query = supabase
    .from('memories')
    .select('*')
    .eq('user_id', user.id)
    .lt('created_at', beforeCreatedAt)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (typeof characterId === 'string') {
    query = query.eq('character_id', characterId)
  } else if (characterId === null) {
    query = query.is('character_id', null)
  }

  const { data, error } = await query

  if (error) {
    console.error('[loadMoreMemories] 失败:', error)
    return []
  }
  return data ?? []
}

export async function deleteMemory(id: string) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

/**
 * 恢复一条刚被删除的记忆（5s UNDO 用）。
 * 保留原 id / created_at，确保聊天中老消息里的 <<memory:id>> 引用不破。
 * 失败抛错由 client 转成 toast.error('恢复失败')。
 */
export async function restoreMemory(snapshot: {
  id: string
  character_id?: string | null
  title: string
  summary: string
  source_quote: string | null
  memory_type: 'fact' | 'event' | 'state'
  importance: number
  created_at: string
  updated_at: string
}) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('memories').insert({
    id: snapshot.id,
    user_id: user.id,
    character_id: snapshot.character_id ?? null,
    title: snapshot.title,
    summary: snapshot.summary,
    source_quote: snapshot.source_quote,
    memory_type: snapshot.memory_type,
    importance: snapshot.importance,
    created_at: snapshot.created_at,
    updated_at: snapshot.updated_at,
  })

  if (error) throw new Error(error.message)
}

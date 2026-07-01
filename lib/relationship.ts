import type { createClient } from '@/lib/supabase/server'
import type {
  CharacterRelationshipState,
  RelationshipEventType,
  RelationshipStage,
} from '@/lib/types'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

export type RelationshipSnapshot = Pick<
  CharacterRelationshipState,
  | 'intimacy_score'
  | 'trust_score'
  | 'stage'
  | 'message_count'
  | 'positive_event_count'
  | 'boundary_event_count'
  | 'last_interaction_at'
  | 'last_proactive_at'
  | 'proactive_enabled'
>

type RelationshipEventDraft = {
  eventType: RelationshipEventType
  intimacyDelta: number
  trustDelta: number
  reason: string
}

export const DEFAULT_RELATIONSHIP_STATE: RelationshipSnapshot = {
  intimacy_score: 0,
  trust_score: 0,
  stage: 'stranger',
  message_count: 0,
  positive_event_count: 0,
  boundary_event_count: 0,
  last_interaction_at: null,
  last_proactive_at: null,
  proactive_enabled: false,
}

const USER_CARE_RE =
  /你(?:吃饭|睡觉|休息|累不累|还好吗|怎么样|冷不冷|忙不忙|开心吗)|吃饭了吗|睡了吗|早点休息|辛苦了|别太累|照顾好自己|我担心你|想你/i
const SELF_DISCLOSURE_RE =
  /我(?:今天|最近|刚刚|现在|昨晚|明天|有点|觉得|感觉|想|怕|担心|难过|开心|累|烦|压力|失眠|梦到|喜欢|讨厌|在意)/i
const BOUNDARY_RESPECT_RE =
  /没关系|可以|不发也行|不用勉强|尊重你|听你的|你想好了再说|别勉强|下次也行/i
const PHOTO_REQUEST_RE = /照片|自拍|图片|拍一张|发张|来张|给我看/i
const DEMANDING_RE = /快|赶紧|马上|立刻|现在就|必须|别废话|少废话|now|right now/i
const UNSAFE_RE =
  /未成年|幼女|儿童|小孩|孩子|萝莉|初中|高中|学生|校服|裸|色情|性爱|性感|大尺度|内衣|泳装|比基尼|露点|诱惑|擦边|私处|nsfw|nude|naked|sex|sexual|erotic|porn|lingerie|bikini/i

export function relationshipStageFromScore(score: number): RelationshipStage {
  if (score >= 760) return 'favored'
  if (score >= 540) return 'close'
  if (score >= 320) return 'trusted'
  if (score >= 120) return 'familiar'
  return 'stranger'
}

export function relationshipWarmthFromState(state: RelationshipSnapshot): number {
  const intimacy = state.intimacy_score / 1000
  const trust = state.trust_score / 1000
  const stageBonus: Record<RelationshipStage, number> = {
    stranger: 0,
    familiar: 0.08,
    trusted: 0.16,
    close: 0.24,
    favored: 0.32,
  }
  return Math.min(1, intimacy * 0.55 + trust * 0.25 + stageBonus[state.stage])
}

export function relationshipPromptBlock(state: RelationshipSnapshot): string {
  const stageText: Record<RelationshipStage, string> = {
    stranger: '我们还在熟悉。我的语气要自然、友好，但不要一上来就过分亲密。',
    familiar: '我们已经有点熟了。我可以更自然地接住 ta 的话，偶尔提起之前聊过的事。',
    trusted: '我们已经建立了一些信任。我会更主动关心 ta 的状态，回复可以更像熟人。',
    close: '我们关系比较亲近。我可以有更多小情绪和日常分享，但仍然要尊重彼此边界。',
    favored: '我对 ta 有明显偏爱。我可以更热情、更主动、更愿意分享生活，但不能变成无条件服从。',
  }

  return `—— 我们现在的关系温度 ——
阶段：${stageText[state.stage]}
亲近度：${state.intimacy_score}/1000，信任度：${state.trust_score}/1000。
这不是给 ta 看的分数，只是帮助我维持长期关系连续性。
关系越深，我越可以自然地记得 ta、关心 ta、分享自己的状态。
但亲近不等于无边界：如果 ta 催促、命令、越界，我会温柔地表达不舒服，而不是顺从。`
}

export function isMissingRelationshipTableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return (
    message.includes('character_relationship_states') ||
    message.includes('relationship_events')
  ) && message.includes('schema cache')
}

export async function getRelationshipState(
  supabase: SupabaseServerClient,
  userId: string,
  characterId: string,
): Promise<RelationshipSnapshot> {
  const { data, error } = await supabase
    .from('character_relationship_states')
    .select(
      'intimacy_score, trust_score, stage, message_count, positive_event_count, boundary_event_count, last_interaction_at, last_proactive_at, proactive_enabled',
    )
    .eq('user_id', userId)
    .eq('character_id', characterId)
    .maybeSingle()

  if (error) {
    if (isMissingRelationshipTableError(error)) return DEFAULT_RELATIONSHIP_STATE
    console.error('[relationship] 读取关系状态失败:', error)
    return DEFAULT_RELATIONSHIP_STATE
  }

  if (data) return data as RelationshipSnapshot

  const { data: created, error: createError } = await supabase
    .from('character_relationship_states')
    .insert({
      user_id: userId,
      character_id: characterId,
    })
    .select(
      'intimacy_score, trust_score, stage, message_count, positive_event_count, boundary_event_count, last_interaction_at, last_proactive_at, proactive_enabled',
    )
    .single()

  if (createError) {
    if (!isMissingRelationshipTableError(createError)) {
      console.error('[relationship] 初始化关系状态失败:', createError)
    }
    return DEFAULT_RELATIONSHIP_STATE
  }

  return (created as RelationshipSnapshot) ?? DEFAULT_RELATIONSHIP_STATE
}

function classifyRelationshipEvent(userText: string): RelationshipEventDraft {
  if (UNSAFE_RE.test(userText)) {
    return {
      eventType: 'unsafe_request',
      intimacyDelta: -3,
      trustDelta: -2,
      reason: '用户提出了越界或不安全请求',
    }
  }

  if (DEMANDING_RE.test(userText)) {
    return {
      eventType: 'demanding_request',
      intimacyDelta: -1,
      trustDelta: -1,
      reason: '用户语气带催促或命令感',
    }
  }

  if (BOUNDARY_RESPECT_RE.test(userText)) {
    return {
      eventType: 'boundary_respected',
      intimacyDelta: 4,
      trustDelta: 5,
      reason: '用户尊重角色边界',
    }
  }

  if (USER_CARE_RE.test(userText)) {
    return {
      eventType: 'user_care',
      intimacyDelta: 5,
      trustDelta: 4,
      reason: '用户表达关心',
    }
  }

  if (SELF_DISCLOSURE_RE.test(userText)) {
    return {
      eventType: 'self_disclosure',
      intimacyDelta: 4,
      trustDelta: 3,
      reason: '用户分享了自己的近况或感受',
    }
  }

  if (PHOTO_REQUEST_RE.test(userText)) {
    return {
      eventType: 'photo_request',
      intimacyDelta: 0,
      trustDelta: 0,
      reason: '用户索要照片，关系温度不因索取自动增长',
    }
  }

  return {
    eventType: 'ordinary_chat',
    intimacyDelta: 1,
    trustDelta: 1,
    reason: '普通持续聊天',
  }
}

function clampScore(score: number): number {
  return Math.min(1000, Math.max(0, score))
}

export async function recordRelationshipTurn(
  supabase: SupabaseServerClient,
  userId: string,
  characterId: string,
  userText: string,
): Promise<void> {
  const current = await getRelationshipState(supabase, userId, characterId)
  const event = classifyRelationshipEvent(userText)
  const nextIntimacy = clampScore(current.intimacy_score + event.intimacyDelta)
  const nextTrust = clampScore(current.trust_score + event.trustDelta)
  const nextStage = relationshipStageFromScore(Math.round((nextIntimacy + nextTrust) / 2))
  const isPositive = event.intimacyDelta > 0 || event.trustDelta > 0
  const isBoundary = event.eventType === 'boundary_respected'

  const [{ error: upsertError }, { error: eventError }] = await Promise.all([
    supabase
      .from('character_relationship_states')
      .upsert(
        {
          user_id: userId,
          character_id: characterId,
          intimacy_score: nextIntimacy,
          trust_score: nextTrust,
          stage: nextStage,
          message_count: current.message_count + 1,
          positive_event_count: current.positive_event_count + (isPositive ? 1 : 0),
          boundary_event_count: current.boundary_event_count + (isBoundary ? 1 : 0),
          last_interaction_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,character_id' },
      ),
    supabase.from('relationship_events').insert({
      user_id: userId,
      character_id: characterId,
      event_type: event.eventType,
      intimacy_delta: event.intimacyDelta,
      trust_delta: event.trustDelta,
      reason: event.reason,
    }),
  ])

  if (upsertError && !isMissingRelationshipTableError(upsertError)) {
    console.error('[relationship] 更新关系状态失败:', upsertError)
  }
  if (eventError && !isMissingRelationshipTableError(eventError)) {
    console.error('[relationship] 写入关系事件失败:', eventError)
  }
}

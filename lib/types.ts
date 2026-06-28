/* ─── 共享类型定义 ─── */

export type MessageRole = 'user' | 'assistant'

export interface DbMessage {
  id: string
  user_id: string
  role: MessageRole
  content: string
  emotion: Emotion | null
  created_at: string
}

/* 记忆分层：
   - fact  长期事实（住上海、做产品经理、女朋友叫小梦）
   - event 一次性事件（昨天吃了川菜、今早睡过头）
   - state 当前状态（最近压力大、在追这部剧） */
export type MemoryType = 'fact' | 'event' | 'state'

export interface Memory {
  id: string
  user_id: string
  title: string
  summary: string
  source_quote: string | null
  /* 重要性 1-10，低分不进 system prompt 避免污染 */
  importance: number
  memory_type: MemoryType
  created_at: string
  updated_at: string
}

/* 单条消息的情绪标签（异步打标，可能为 null） */
export type Emotion = 'happy' | 'calm' | 'sad' | 'anxious' | 'angry' | 'neutral'

export type AiPersona = 'gentle' | 'calm' | 'lively' | 'crisp'
export type AiGender = 'male' | 'female' | 'unspecified'

export interface UserProfile {
  id: string
  nickname: string | null
  ai_name: string
  memory_enabled: boolean
  about_me: string | null
  ai_persona: AiPersona
  ai_gender: AiGender
  ai_custom_prompt: string | null
  created_at: string
}

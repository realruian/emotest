/* ─── 共享类型定义 ─── */

export type MessageRole = 'user' | 'assistant'

export interface DbMessage {
  id: string
  user_id: string
  character_id: string | null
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
  character_id: string | null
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
export type CharacterPhotoType =
  | 'selfie_face'
  | 'nail_hand'
  | 'food_pov'
  | 'hair_back'
  | 'desk_life'
  | 'outfit_mirror'
export type RelationshipStage = 'stranger' | 'familiar' | 'trusted' | 'close' | 'favored'
export type RelationshipEventType =
  | 'ordinary_chat'
  | 'user_care'
  | 'self_disclosure'
  | 'boundary_respected'
  | 'photo_request'
  | 'demanding_request'
  | 'unsafe_request'

export interface AiCharacter {
  id: string
  user_id: string
  name: string
  ai_persona: AiPersona
  ai_gender: AiGender
  ai_custom_prompt: string | null
  visual_profile: string | null
  identity_image_path: string | null
  identity_image_generated_at: string | null
  avatar_color: string
  is_default: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface CharacterRelationshipState {
  id: string
  user_id: string
  character_id: string
  intimacy_score: number
  trust_score: number
  stage: RelationshipStage
  message_count: number
  positive_event_count: number
  boundary_event_count: number
  last_interaction_at: string | null
  last_proactive_at: string | null
  proactive_enabled: boolean
  created_at: string
  updated_at: string
}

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

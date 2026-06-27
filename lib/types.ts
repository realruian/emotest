/* ─── 共享类型定义 ─── */

export type MessageRole = 'user' | 'assistant'

export interface DbMessage {
  id: string
  user_id: string
  role: MessageRole
  content: string
  created_at: string
}

export interface Memory {
  id: string
  user_id: string
  title: string
  summary: string
  source_quote: string | null
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  nickname: string | null
  ai_name: string
  memory_enabled: boolean
  about_me: string | null
  created_at: string
}

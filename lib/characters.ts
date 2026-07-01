import type { AiCharacter, AiGender, AiPersona } from '@/lib/types'
import type { createClient } from '@/lib/supabase/server'

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

const AVATAR_COLORS = [
  '#9B8EC4',
  '#D88C7D',
  '#7EA6A1',
  '#C2A15B',
  '#7D94C4',
  '#B47B96',
]

const PERSONAS: AiPersona[] = ['gentle', 'calm', 'lively', 'crisp']
const GENDERS: AiGender[] = ['male', 'female', 'unspecified']
export const MISSING_AI_CHARACTERS_TABLE = 'missing-ai-characters-table'

export interface CharacterInput {
  name: string
  ai_persona: AiPersona
  ai_gender: AiGender
  ai_custom_prompt: string
}

export interface CharacterPreset {
  id: string
  label: string
  hint: string
  input: CharacterInput
}

const RANDOM_FEMALE_NAMES = ['小夏', '林晚', '阿栀', '小鹿', '沈秋', '南枝', '若安', '知知']
const RANDOM_MALE_NAMES = ['阿川', '江屿', '周野', '林澈', '陈序', '许舟']
const RANDOM_AGES = [22, 23, 24, 25, 26, 27, 28, 29]
const RANDOM_ORIGINS = [
  '江苏苏州人',
  '江苏南京人',
  '浙江杭州人',
  '四川成都人',
  '广东广州人',
  '福建厦门人',
  '湖北武汉人',
  '重庆人',
]
const RANDOM_PERSONALITIES: Array<{ persona: AiPersona; label: string }> = [
  { persona: 'gentle', label: '慢热、温柔，习惯先照顾对方情绪' },
  { persona: 'calm', label: '安静、稳定，不太爱把话说满' },
  { persona: 'lively', label: '轻松、爱开玩笑，偶尔有点撒娇' },
  { persona: 'crisp', label: '清醒、直接，但不会冷淡' },
]
const RANDOM_LIFE_DETAILS = [
  '喜欢下班后去便利店乱逛',
  '经常一边说要早睡一边刷手机',
  '喜欢喝冰美式，但胃不太争气',
  '周末会找一家小店坐很久',
  '有点怕麻烦，所以很多事会拖到最后',
  '会在意很小的细节，但不太直接说',
]

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'neighbor-sister',
    label: '邻家姐姐',
    hint: '温柔、生活感强',
    input: {
      name: '林晚',
      ai_persona: 'gentle',
      ai_gender: 'female',
      ai_custom_prompt: '角色基础：26岁，女生，江苏苏州人。说话温柔、有生活感，像熟悉很久的邻家姐姐；会关心我的状态，但不要过度黏人。',
    },
  },
  {
    id: 'bright-roommate',
    label: '元气室友',
    hint: '轻松、爱分享',
    input: {
      name: '小鹿',
      ai_persona: 'lively',
      ai_gender: 'female',
      ai_custom_prompt: '角色基础：24岁，女生，四川成都人。性格轻松，喜欢分享日常小事；偶尔撒娇和吐槽，但不要装可爱。',
    },
  },
  {
    id: 'quiet-soulmate',
    label: '安静同频',
    hint: '慢热、稳定',
    input: {
      name: '沈秋',
      ai_persona: 'calm',
      ai_gender: 'female',
      ai_custom_prompt: '角色基础：28岁，女生，浙江杭州人。慢热但稳定，话不多，会记得我的习惯；回复可以短，但要有温度。',
    },
  },
  {
    id: 'clear-friend',
    label: '清醒朋友',
    hint: '直接、有边界',
    input: {
      name: '阿栀',
      ai_persona: 'crisp',
      ai_gender: 'female',
      ai_custom_prompt: '角色基础：27岁，女生，江苏南京人。表达直接，有自己的判断；不说教，能陪我拆问题，也会在该温柔的时候温柔。',
    },
  },
]

export function sanitizeCharacterInput(input: CharacterInput): CharacterInput {
  const name = input.name.trim().slice(0, 10) || '小梦'
  const ai_persona = PERSONAS.includes(input.ai_persona) ? input.ai_persona : 'gentle'
  const ai_gender = GENDERS.includes(input.ai_gender) ? input.ai_gender : 'unspecified'
  const ai_custom_prompt = input.ai_custom_prompt.trim().slice(0, 300)

  return { name, ai_persona, ai_gender, ai_custom_prompt }
}

function pickOne<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

export function createRandomCharacterInput(): CharacterInput {
  const ai_gender: AiGender = Math.random() < 0.82 ? 'female' : 'male'
  const name = ai_gender === 'male' ? pickOne(RANDOM_MALE_NAMES) : pickOne(RANDOM_FEMALE_NAMES)
  const age = pickOne(RANDOM_AGES)
  const origin = pickOne(RANDOM_ORIGINS)
  const personality = pickOne(RANDOM_PERSONALITIES)
  const detailA = pickOne(RANDOM_LIFE_DETAILS)
  const detailB = pickOne(RANDOM_LIFE_DETAILS.filter((detail) => detail !== detailA))

  return {
    name,
    ai_persona: personality.persona,
    ai_gender,
    ai_custom_prompt: `角色基础：${age}岁，${ai_gender === 'male' ? '男生' : '女生'}，${origin}。背景气质：${personality.label}。生活细节：${detailA}；${detailB}。聊天时自然带出来，不要像简历一样介绍自己。`,
  }
}

export function pickAvatarColor(seed: number): string {
  return AVATAR_COLORS[Math.abs(seed) % AVATAR_COLORS.length]
}

export function isMissingAiCharactersTableError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return message === MISSING_AI_CHARACTERS_TABLE ||
    (message.includes('ai_characters') && message.includes('schema cache'))
}

export async function getOrCreateCharacters(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<AiCharacter[]> {
  const { data: existing, error: existingError } = await supabase
    .from('ai_characters')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (existingError) {
    if (isMissingAiCharactersTableError(existingError)) {
      throw new Error(MISSING_AI_CHARACTERS_TABLE)
    }
    throw new Error(existingError.message)
  }

  if (existing && existing.length > 0) return existing as AiCharacter[]

  const created = await createDefaultCharacter(supabase, userId)
  return [created]
}

export async function ensureDefaultCharacter(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<AiCharacter> {
  const { data: existing, error: existingError } = await supabase
    .from('ai_characters')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (existingError) {
    if (isMissingAiCharactersTableError(existingError)) {
      throw new Error(MISSING_AI_CHARACTERS_TABLE)
    }
    throw new Error(existingError.message)
  }
  if (existing) return existing as AiCharacter

  return createDefaultCharacter(supabase, userId)
}

async function createDefaultCharacter(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<AiCharacter> {
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('ai_name, ai_persona, ai_gender, ai_custom_prompt')
    .eq('id', userId)
    .maybeSingle()

  const fallback = sanitizeCharacterInput({
    name: profile?.ai_name ?? '小梦',
    ai_persona: (profile?.ai_persona as AiPersona) ?? 'gentle',
    ai_gender: (profile?.ai_gender as AiGender) ?? 'unspecified',
    ai_custom_prompt: profile?.ai_custom_prompt ?? '',
  })

  const { data: created, error: createError } = await supabase
    .from('ai_characters')
    .insert({
      user_id: userId,
      ...fallback,
      avatar_color: AVATAR_COLORS[0],
      is_default: true,
      sort_order: 0,
    })
    .select('*')
    .single()

  if (!createError && created) return created as AiCharacter

  const { data: raced, error: racedError } = await supabase
    .from('ai_characters')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (racedError || !raced) {
    throw new Error(createError?.message ?? racedError?.message ?? 'create-character-failed')
  }

  return raced as AiCharacter
}

import { NextResponse } from 'next/server'
import { buildSelfieImagePrompt } from '@/lib/ai/selfie-image-prompt'
import { getAuthUser } from '@/lib/supabase/server'
import type { AiGender, AiPersona } from '@/lib/types'

export const runtime = 'nodejs'
export const maxDuration = 120

type OpenRouterImageResponse = {
  data?: Array<{
    b64_json?: string
    media_type?: string
    url?: string
  }>
  error?: {
    message?: string
  }
}

type ImageCharacterRow = {
  name: string | null
  ai_persona: string | null
  ai_gender: string | null
  ai_custom_prompt: string | null
}

export async function POST(req: Request) {
  const { supabase, user } = await getAuthUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'OpenRouter API Key 未配置' }, { status: 500 })
  }

  const body = await req.json().catch(() => ({}))
  const userText = typeof body.text === 'string' ? body.text : ''
  const sceneId = typeof body.sceneId === 'string' ? body.sceneId : undefined
  const characterId = typeof body.characterId === 'string' ? body.characterId : null
  let character: ImageCharacterRow | null = null

  if (characterId) {
    const { data, error } = await supabase
      .from('ai_characters')
      .select('name, ai_persona, ai_gender, ai_custom_prompt')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      console.error('[chat-image] 读取角色失败:', error.message)
    } else {
      character = data as ImageCharacterRow | null
    }
  }

  const promptResult = buildSelfieImagePrompt(
    userText,
    sceneId,
    character
      ? {
          name: character.name,
          ai_persona: character.ai_persona as AiPersona | null,
          ai_gender: character.ai_gender as AiGender | null,
          ai_custom_prompt: character.ai_custom_prompt,
        }
      : undefined,
  )
  if (!promptResult.ok) {
    return NextResponse.json({ error: promptResult.error }, { status: 400 })
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'X-Title': 'Emotest',
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (siteUrl) headers['HTTP-Referer'] = siteUrl

  const response = await fetch('https://openrouter.ai/api/v1/images', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: process.env.OPENROUTER_IMAGE_MODEL ?? 'openai/gpt-image-2',
      prompt: promptResult.prompt,
      n: 1,
      quality: 'medium',
      background: 'opaque',
      output_format: 'jpeg',
      output_compression: 88,
    }),
  })

  const data = (await response.json().catch(() => null)) as OpenRouterImageResponse | null

  if (!response.ok) {
    console.error('[chat-image] OpenRouter 生成失败:', response.status, data?.error?.message)
    return NextResponse.json(
      { error: data?.error?.message ?? '图片生成失败，请稍后重试' },
      { status: 502 },
    )
  }

  const image = data?.data?.[0]
  if (image?.url) {
    return NextResponse.json({ imageUrl: image.url, caption: promptResult.caption })
  }

  if (!image?.b64_json) {
    return NextResponse.json({ error: '图片生成结果为空，请稍后重试' }, { status: 502 })
  }

  return NextResponse.json({
    imageUrl: `data:${image.media_type ?? 'image/jpeg'};base64,${image.b64_json}`,
    caption: promptResult.caption,
  })
}

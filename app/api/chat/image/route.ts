import { NextResponse } from 'next/server'
import {
  buildDefaultVisualProfile,
  buildSelfieImagePrompt,
  type SelfieImageCharacterContext,
} from '@/lib/ai/selfie-image-prompt'
import { getLifePhotoScene } from '@/lib/ai/life-photo-scenes'
import {
  DEFAULT_PHOTO_TYPE,
  inferPhotoTypeFromText,
  isCharacterPhotoType,
  shouldSaveFaceIdentityReference,
  usesFaceIdentityReference,
} from '@/lib/ai/photo-types'
import {
  buildPhotoContextMessage,
  buildPhotoImageMessage,
  PHOTO_STORAGE_BUCKET,
} from '@/lib/ai/photo-context'
import { createClient, getAuthUser } from '@/lib/supabase/server'
import type { AiGender, AiPersona, CharacterPhotoType } from '@/lib/types'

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
  id: string
  name: string | null
  ai_persona: string | null
  ai_gender: string | null
  ai_custom_prompt: string | null
  visual_profile?: string | null
  identity_image_path?: string | null
  identity_image_generated_at?: string | null
}

type OpenRouterImagePayload = {
  model: string
  prompt: string
  n: number
  quality: 'medium'
  background: 'opaque'
  output_format: 'jpeg'
  output_compression: number
  image?: string
}

const IDENTITY_BUCKET = 'ai-character-identity'
const IDENTITY_SIGNED_URL_SECONDS = 10 * 60

function isMissingIdentityColumnError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  return message.includes('visual_profile') ||
    message.includes('identity_image_path') ||
    message.includes('identity_image_generated_at') ||
    message.includes('schema cache')
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message)
  }
  return String(error)
}

function isMissingPhotoTableError(error: unknown) {
  const message = getErrorMessage(error)
  return message.includes('character_photo_profiles') ||
    message.includes('character_photo_history') ||
    message.includes('schema cache')
}

function toCharacterContext(
  character: ImageCharacterRow | null,
  hasIdentityReference: boolean,
): SelfieImageCharacterContext | undefined {
  if (!character) return undefined
  return {
    name: character.name,
    ai_persona: character.ai_persona as AiPersona | null,
    ai_gender: character.ai_gender as AiGender | null,
    ai_custom_prompt: character.ai_custom_prompt,
    visual_profile: character.visual_profile,
    has_identity_reference: hasIdentityReference,
  }
}

async function getSignedIdentityImageUrl(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string | null | undefined,
) {
  if (!path) return null
  const { data, error } = await supabase
    .storage
    .from(IDENTITY_BUCKET)
    .createSignedUrl(path, IDENTITY_SIGNED_URL_SECONDS)

  if (error) {
    console.error('[chat-image] 创建身份参考图签名链接失败:', error.message)
    return null
  }
  return data.signedUrl
}

async function generatedImageToBlob(image: NonNullable<OpenRouterImageResponse['data']>[number]) {
  if (image.b64_json) {
    return new Blob([Buffer.from(image.b64_json, 'base64')], {
      type: image.media_type ?? 'image/jpeg',
    })
  }

  if (!image.url) return null
  const response = await fetch(image.url)
  if (!response.ok) {
    console.error('[chat-image] 下载身份参考图失败:', response.status)
    return null
  }
  return response.blob()
}

async function saveIdentityReferenceIfNeeded({
  supabase,
  userId,
  character,
  image,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  character: ImageCharacterRow | null
  image: NonNullable<OpenRouterImageResponse['data']>[number]
}) {
  if (!character?.id || character.identity_image_path) return

  const blob = await generatedImageToBlob(image)
  if (!blob) return

  const path = `${userId}/${character.id}/identity.jpg`
  const { error: uploadError } = await supabase
    .storage
    .from(IDENTITY_BUCKET)
    .upload(path, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: true,
    })

  if (uploadError) {
    console.error('[chat-image] 保存身份参考图失败:', uploadError.message)
    return
  }

  const context = toCharacterContext(character, false)
  const visualProfile = character.visual_profile?.trim() ||
    buildDefaultVisualProfile(context)

  const { error: updateError } = await supabase
    .from('ai_characters')
    .update({
      identity_image_path: path,
      identity_image_generated_at: new Date().toISOString(),
      visual_profile: visualProfile,
      updated_at: new Date().toISOString(),
    })
    .eq('id', character.id)
    .eq('user_id', userId)

  if (updateError) {
    console.error('[chat-image] 回写身份参考图失败:', updateError.message)
  }
}

function imageExtensionFromMime(mime: string | undefined) {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'jpg'
}

async function saveGeneratedPhotoAsset({
  supabase,
  userId,
  character,
  image,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  character: ImageCharacterRow | null
  image: NonNullable<OpenRouterImageResponse['data']>[number]
}) {
  if (!character?.id) return null

  const blob = await generatedImageToBlob(image)
  if (!blob) return null

  const extension = imageExtensionFromMime(blob.type)
  const path = `${userId}/${character.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`
  const { error } = await supabase
    .storage
    .from(PHOTO_STORAGE_BUCKET)
    .upload(path, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: false,
    })

  if (error) {
    console.error('[chat-image] 保存照片文件失败:', error.message)
    return null
  }

  return path
}

async function recordCharacterPhotoEvent({
  supabase,
  userId,
  character,
  photoType,
  sceneId,
  caption,
  userText,
  imagePath,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  character: ImageCharacterRow | null
  photoType: CharacterPhotoType
  sceneId?: string
  caption: string
  userText: string
  imagePath?: string | null
}) {
  if (!character?.id) return

  const now = new Date().toISOString()
  const promptSummary = userText
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
  const profilePayload: {
    character_id: string
    user_id: string
    last_photo_type: CharacterPhotoType
    updated_at: string
    face_reference_path?: string
    visual_profile?: string
  } = {
    character_id: character.id,
    user_id: userId,
    last_photo_type: photoType,
    updated_at: now,
  }
  if (character.identity_image_path) {
    profilePayload.face_reference_path = character.identity_image_path
  }
  if (character.visual_profile?.trim()) {
    profilePayload.visual_profile = character.visual_profile
  }

  const { error: profileError } = await supabase
    .from('character_photo_profiles')
    .upsert(profilePayload, { onConflict: 'character_id' })

  if (profileError && !isMissingPhotoTableError(profileError)) {
    console.error('[chat-image] 更新照片资料失败:', profileError.message)
  }

  const { error: historyError } = await supabase
    .from('character_photo_history')
    .insert({
      user_id: userId,
      character_id: character.id,
      photo_type: photoType,
      scene_id: sceneId ?? null,
      caption,
      image_path: imagePath ?? null,
      prompt_summary: promptSummary,
    })

  if (historyError && !isMissingPhotoTableError(historyError)) {
    console.error('[chat-image] 记录照片历史失败:', historyError.message)
  }
}

async function savePhotoConversationContext({
  supabase,
  userId,
  character,
  userText,
  photoType,
  sceneId,
  caption,
  contextSummary,
  imagePath,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>
  userId: string
  character: ImageCharacterRow | null
  userText: string
  photoType: CharacterPhotoType
  sceneId?: string
  caption: string
  contextSummary: string
  imagePath?: string | null
}) {
  const photoContextMessage = buildPhotoContextMessage({
    aiName: character?.name?.trim() || '我',
    userText,
    photoType,
    sceneId,
    caption,
    contextSummary,
  })

  if (!character?.id) return photoContextMessage

  const rows: Array<{
    user_id: string
    character_id: string
    role: 'user' | 'assistant'
    content: string
  }> = []

  if (userText.trim()) {
    rows.push({
      user_id: userId,
      character_id: character.id,
      role: 'user',
      content: userText.trim(),
    })
  }

  if (caption.trim()) {
    rows.push({
      user_id: userId,
      character_id: character.id,
      role: 'assistant',
      content: caption.trim(),
    })
  }

  if (imagePath) {
    rows.push({
      user_id: userId,
      character_id: character.id,
      role: 'assistant',
      content: buildPhotoImageMessage({
        path: imagePath,
        photoType,
        caption,
        sceneId,
      }),
    })
  }

  rows.push({
    user_id: userId,
    character_id: character.id,
    role: 'assistant',
    content: photoContextMessage,
  })

  const { error } = await supabase.from('messages').insert(rows)
  if (error) {
    console.error('[chat-image] 保存照片上下文消息失败:', error.message)
  }

  return photoContextMessage
}

async function postOpenRouterImage(
  headers: Record<string, string>,
  payload: OpenRouterImagePayload,
) {
  const response = await fetch('https://openrouter.ai/api/v1/images', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  const data = (await response.json().catch(() => null)) as OpenRouterImageResponse | null
  return { response, data }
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
  const scenePhotoType = sceneId ? getLifePhotoScene(sceneId)?.photoType : null
  const bodyPhotoType: CharacterPhotoType | null = isCharacterPhotoType(body.photoType)
    ? body.photoType
    : null
  const requestedPhotoType =
    scenePhotoType ??
    bodyPhotoType ??
    inferPhotoTypeFromText(userText, DEFAULT_PHOTO_TYPE)
  let character: ImageCharacterRow | null = null
  let identityColumnsAvailable = true

  if (characterId) {
    const { data, error } = await supabase
      .from('ai_characters')
      .select('id, name, ai_persona, ai_gender, ai_custom_prompt, visual_profile, identity_image_path, identity_image_generated_at')
      .eq('id', characterId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      if (isMissingIdentityColumnError(error)) {
        identityColumnsAvailable = false
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('ai_characters')
          .select('id, name, ai_persona, ai_gender, ai_custom_prompt')
          .eq('id', characterId)
          .eq('user_id', user.id)
          .maybeSingle()

        if (fallbackError) {
          console.error('[chat-image] 读取角色失败:', fallbackError.message)
        } else {
          character = fallbackData as ImageCharacterRow | null
        }
      } else {
        console.error('[chat-image] 读取角色失败:', error.message)
      }
    } else {
      character = data as ImageCharacterRow | null
    }
  }

  const shouldUseFaceReference = usesFaceIdentityReference(requestedPhotoType)
  const referenceImageUrl = identityColumnsAvailable && shouldUseFaceReference
    ? await getSignedIdentityImageUrl(supabase, character?.identity_image_path)
    : null

  const promptResult = buildSelfieImagePrompt(
    userText,
    sceneId,
    toCharacterContext(character, Boolean(referenceImageUrl)),
    requestedPhotoType,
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

  const basePayload: OpenRouterImagePayload = {
    model: process.env.OPENROUTER_IMAGE_MODEL ?? 'openai/gpt-image-2',
    prompt: promptResult.prompt,
    n: 1,
    quality: 'medium',
    background: 'opaque',
    output_format: 'jpeg',
    output_compression: 88,
  }

  const firstPayload = referenceImageUrl
    ? { ...basePayload, image: referenceImageUrl }
    : basePayload

  let { response, data } = await postOpenRouterImage(headers, firstPayload)

  if (!response.ok && referenceImageUrl) {
    console.error('[chat-image] OpenRouter 参考图生成失败，降级重试:', response.status, data?.error?.message)
    ;({ response, data } = await postOpenRouterImage(headers, basePayload))
  }

  if (!response.ok) {
    console.error('[chat-image] OpenRouter 生成失败:', response.status, data?.error?.message)
    return NextResponse.json(
      { error: data?.error?.message ?? '图片生成失败，请稍后重试' },
      { status: 502 },
    )
  }

  const image = data?.data?.[0]
  if (image?.url) {
    if (identityColumnsAvailable && shouldSaveFaceIdentityReference(promptResult.photoType)) {
      await saveIdentityReferenceIfNeeded({
        supabase,
        userId: user.id,
        character,
        image,
      })
    }
    const imagePath = await saveGeneratedPhotoAsset({
      supabase,
      userId: user.id,
      character,
      image,
    })
    await recordCharacterPhotoEvent({
      supabase,
      userId: user.id,
      character,
      photoType: promptResult.photoType,
      sceneId,
      caption: promptResult.caption,
      userText,
      imagePath,
    })
    const photoContextMessage = await savePhotoConversationContext({
      supabase,
      userId: user.id,
      character,
      userText,
      photoType: promptResult.photoType,
      sceneId,
      caption: promptResult.caption,
      contextSummary: promptResult.contextSummary,
      imagePath,
    })
    return NextResponse.json({
      imageUrl: image.url,
      caption: promptResult.caption,
      photoType: promptResult.photoType,
      photoContextMessage,
    })
  }

  if (!image?.b64_json) {
    return NextResponse.json({ error: '图片生成结果为空，请稍后重试' }, { status: 502 })
  }

  if (identityColumnsAvailable && shouldSaveFaceIdentityReference(promptResult.photoType)) {
    await saveIdentityReferenceIfNeeded({
      supabase,
      userId: user.id,
      character,
      image,
    })
  }
  const imagePath = await saveGeneratedPhotoAsset({
    supabase,
    userId: user.id,
    character,
    image,
  })
  await recordCharacterPhotoEvent({
    supabase,
    userId: user.id,
    character,
    photoType: promptResult.photoType,
    sceneId,
    caption: promptResult.caption,
    userText,
    imagePath,
  })
  const photoContextMessage = await savePhotoConversationContext({
    supabase,
    userId: user.id,
    character,
    userText,
    photoType: promptResult.photoType,
    sceneId,
    caption: promptResult.caption,
    contextSummary: promptResult.contextSummary,
    imagePath,
  })

  return NextResponse.json({
    imageUrl: `data:${image.media_type ?? 'image/jpeg'};base64,${image.b64_json}`,
    caption: promptResult.caption,
    photoType: promptResult.photoType,
    photoContextMessage,
  })
}

import type { CharacterPhotoType } from '@/lib/types'
import { isCharacterPhotoType } from '@/lib/ai/photo-types'

export const PHOTO_CONTEXT_PREFIX = '[[EMOTEST_PHOTO_CONTEXT]]'
export const PHOTO_IMAGE_PREFIX = '[[EMOTEST_IMAGE_MESSAGE]]'
export const PHOTO_STORAGE_BUCKET = 'ai-character-photos'

export type PhotoImageMessagePayload = {
  path: string
  photoType: CharacterPhotoType
  caption: string
  sceneId?: string
}

const PHOTO_TYPE_LABELS: Record<CharacterPhotoType, string> = {
  selfie_face: '露脸自拍',
  nail_hand: '美甲/手部照片',
  food_pov: '吃喝照片',
  hair_back: '头发背面/侧后方照片',
  desk_life: '生活快照',
  outfit_mirror: '穿搭镜照',
}

export function isPhotoContextMessage(content: string): boolean {
  return content.trimStart().startsWith(PHOTO_CONTEXT_PREFIX)
}

export function isPhotoImageMessage(content: string): boolean {
  return content.trimStart().startsWith(PHOTO_IMAGE_PREFIX)
}

export function isPhotoMetadataMessage(content: string): boolean {
  return isPhotoContextMessage(content) || isPhotoImageMessage(content)
}

export function buildPhotoImageMessage(payload: PhotoImageMessagePayload): string {
  return `${PHOTO_IMAGE_PREFIX}${JSON.stringify(payload)}`
}

export function parsePhotoImageMessage(content: string): PhotoImageMessagePayload | null {
  const trimmed = content.trimStart()
  if (!trimmed.startsWith(PHOTO_IMAGE_PREFIX)) return null

  try {
    const payload = JSON.parse(trimmed.slice(PHOTO_IMAGE_PREFIX.length)) as Partial<PhotoImageMessagePayload>
    if (
      typeof payload.path !== 'string' ||
      !payload.path ||
      !isCharacterPhotoType(payload.photoType) ||
      typeof payload.caption !== 'string'
    ) {
      return null
    }

    return {
      path: payload.path,
      photoType: payload.photoType,
      caption: payload.caption,
      sceneId: typeof payload.sceneId === 'string' ? payload.sceneId : undefined,
    }
  } catch {
    return null
  }
}

export function buildPhotoContextMessage({
  aiName,
  userText,
  photoType,
  sceneId,
  caption,
  contextSummary,
}: {
  aiName: string
  userText: string
  photoType: CharacterPhotoType
  sceneId?: string
  caption: string
  contextSummary: string
}): string {
  return [
    PHOTO_CONTEXT_PREFIX,
    `内部照片上下文：${aiName}刚刚给用户发了一张照片。`,
    `照片类型：${PHOTO_TYPE_LABELS[photoType]}。`,
    sceneId ? `场景 id：${sceneId}。` : '',
    `照片可见内容：${contextSummary}。`,
    caption ? `${aiName}发图时说：${caption}` : '',
    userText ? `用户当时问：${userText}` : '',
    '后续如果用户追问“这是什么”“吃啥啦”“好不好吃”“再来一张”等，要承认这张照片已经发过，并基于上面的可见内容自然接话。',
    '不要提到“内部照片上下文”、照片类型字段、场景 id 或本标记。',
  ].filter(Boolean).join('\n')
}

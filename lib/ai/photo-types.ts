import type { CharacterPhotoType } from '@/lib/types'

export const DEFAULT_PHOTO_TYPE: CharacterPhotoType = 'selfie_face'

export const CHARACTER_PHOTO_TYPES: CharacterPhotoType[] = [
  'selfie_face',
  'nail_hand',
  'food_pov',
  'hair_back',
  'desk_life',
  'outfit_mirror',
]

const REPEAT_ONLY_RE =
  /^(?:再|还|又|多|换|重来|再来|再发|再拍|another|one more|more|again).{0,12}(?:一张|张|照片|自拍|图|photo|picture|pic)?$/i

const NAIL_RE = /美甲|指甲|甲片|手指|手背|手给|看看手|nail|manicure/i
const FOOD_RE = /吃|饭|餐|菜|外卖|火锅|面|咖啡|奶茶|饮料|喝|零食|甜品|food|meal|coffee|drink/i
const HAIR_RE = /后脑勺|背影|头发后面|发型|头发|染发|烫发|吹头|hair/i
const OUTFIT_RE = /穿搭|衣服|镜子|全身|半身|outfit|mirror/i
const DESK_RE = /在干嘛|在干吗|干啥|忙什么|做什么|桌|电脑|书|便利店|路上|上班|学习|desk|laptop|book|store|working/i
const FACE_RE = /自拍|露脸|看看你|看你|你现在|照片|图片|photo|selfie|picture|pic/i

export function isCharacterPhotoType(value: unknown): value is CharacterPhotoType {
  return typeof value === 'string' && CHARACTER_PHOTO_TYPES.includes(value as CharacterPhotoType)
}

function hasSpecificPhotoCue(text: string) {
  return NAIL_RE.test(text) ||
    FOOD_RE.test(text) ||
    HAIR_RE.test(text) ||
    OUTFIT_RE.test(text) ||
    DESK_RE.test(text)
}

export function inferPhotoTypeFromText(
  text: string,
  fallback: CharacterPhotoType = DEFAULT_PHOTO_TYPE,
): CharacterPhotoType {
  const value = text.trim()
  if (!value) return fallback
  if (REPEAT_ONLY_RE.test(value) && !hasSpecificPhotoCue(value)) return fallback

  if (NAIL_RE.test(value)) return 'nail_hand'
  if (FOOD_RE.test(value)) return 'food_pov'
  if (HAIR_RE.test(value)) return 'hair_back'
  if (OUTFIT_RE.test(value)) return 'outfit_mirror'
  if (DESK_RE.test(value)) return 'desk_life'
  if (FACE_RE.test(value)) return 'selfie_face'

  return fallback
}

export function usesFaceIdentityReference(photoType: CharacterPhotoType) {
  return photoType === 'selfie_face' || photoType === 'outfit_mirror'
}

export function shouldSaveFaceIdentityReference(photoType: CharacterPhotoType) {
  return photoType === 'selfie_face'
}

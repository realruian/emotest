import {
  isActivityPhotoRequest,
  isSelfieImageRequest,
  getSelfieImageRequestError,
  normalizeSelfieImageHint,
} from '@/lib/ai/selfie-image-guard'
import { getLifePhotoScene, pickLifePhotoScene } from '@/lib/ai/life-photo-scenes'
import {
  DEFAULT_PHOTO_TYPE,
  isCharacterPhotoType,
  usesFaceIdentityReference,
} from '@/lib/ai/photo-types'
import type { AiGender, AiPersona, CharacterPhotoType } from '@/lib/types'

export interface SelfieImageCharacterContext {
  name?: string | null
  ai_persona?: AiPersona | null
  ai_gender?: AiGender | null
  ai_custom_prompt?: string | null
  visual_profile?: string | null
  has_identity_reference?: boolean
}

type PromptResult =
  | {
      ok: true
      prompt: string
      caption: string
      photoType: CharacterPhotoType
      contextSummary: string
    }
  | { ok: false; error: string }

const PERSONA_VISUAL_STYLE: Record<AiPersona, string> = {
  gentle: 'gentle, slightly quiet gaze; soft Chinese girl-next-door internet selfie styling',
  calm: 'quiet, clean, low-key expression; cool-toned Chinese casual selfie styling',
  lively: 'relaxed, youthful, slightly playful gaze; Chinese social-media selfie styling',
  crisp: 'neat, confident, clean expression; polished but still casual Chinese selfie styling',
}

function normalizeCharacterText(text: string | null | undefined): string {
  return (text ?? '')
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)
}

export function buildDefaultVisualProfile(character?: SelfieImageCharacterContext): string {
  const customPrompt = normalizeCharacterText(character?.ai_custom_prompt)
  const gender = inferGender(character)
  const subject = gender === 'male' ? 'young Chinese man' : 'young Chinese woman'
  const persona = character?.ai_persona ?? 'gentle'
  const personaStyle = PERSONA_VISUAL_STYLE[persona] ?? PERSONA_VISUAL_STYLE.gentle

  return [
    `${subject}, ${ageHintFromPrompt(customPrompt)}`,
    'Chinese / East Asian Chinese facial features',
    'soft dark hair, natural dark eyes, believable casual internet selfie look',
    personaStyle,
    customPrompt ? `profile: ${customPrompt}` : '',
  ].filter(Boolean).join('; ')
}

function inferGender(character?: SelfieImageCharacterContext): AiGender {
  if (character?.ai_gender === 'male' || character?.ai_gender === 'female') {
    return character.ai_gender
  }

  const custom = character?.ai_custom_prompt ?? ''
  if (/男生|男性|男的|男/.test(custom)) return 'male'
  if (/女生|女性|女的|女/.test(custom)) return 'female'
  return 'female'
}

function ageHintFromPrompt(customPrompt: string): string {
  const match = customPrompt.match(/(\d{2})\s*岁/)
  const age = match ? Number(match[1]) : NaN
  if (!Number.isFinite(age)) return 'appearing 22 to 26 years old, clearly adult'
  if (age < 22) return 'appearing early 20s, clearly adult'
  if (age <= 29) return `appearing around ${age} years old`
  return 'appearing mid-to-late 20s, clearly adult'
}

function buildCharacterVisualPrompt(
  character: SelfieImageCharacterContext | undefined,
  photoType: CharacterPhotoType,
): string[] {
  const name = normalizeCharacterText(character?.name)
  const customPrompt = normalizeCharacterText(character?.ai_custom_prompt)
  const visualProfile = normalizeCharacterText(character?.visual_profile)
  const gender = inferGender(character)
  const subject =
    gender === 'male'
      ? 'one young adult Chinese man'
      : 'one young adult Chinese woman'
  const persona = character?.ai_persona ?? 'gentle'
  const personaStyle = PERSONA_VISUAL_STYLE[persona] ?? PERSONA_VISUAL_STYLE.gentle
  const faceReferenceExpected = usesFaceIdentityReference(photoType)

  return [
    'Goal: a low-fi Chinese iPhone life photo with Xiaohongshu / Douyin internet-girl feeling, like a private photo casually sent in chat, not a formal portrait.',
    `Recurring character: ${subject}, ${ageHintFromPrompt(customPrompt)}.`,
    'The photo must feel like it belongs to a young adult Chinese / East Asian Chinese person living in mainland China, with contemporary Chinese internet-aesthetic styling.',
    'Age appearance, when a face is visible, must be young adult: no 30s look, no mature auntie styling, no elderly face, no obvious wrinkles, no heavy nasolabial folds, no grandma-like features.',
    visualProfile ? `Stable visual identity profile: ${visualProfile}.` : `Stable visual identity profile: ${buildDefaultVisualProfile(character)}.`,
    character?.has_identity_reference && faceReferenceExpected
      ? 'Identity preservation rule: use the provided reference image as the same recurring person. Preserve her/his facial identity, face shape, eyes, nose, mouth, hair color, and overall recognizable look. Change only scene, lighting, pose, framing, clothes, and expression.'
      : character?.has_identity_reference
        ? 'Identity context: this belongs to the same recurring person, but do not force a front-facing face into this shot. Preserve only plausible hair, skin tone, styling, and everyday-life continuity.'
        : faceReferenceExpected
          ? 'This image may become the character identity reference; make the face distinctive, natural, and reusable for future selfies.'
          : 'This is a casual life detail from the recurring character; it does not need to show the face.',
    name ? `This is the recurring AI character named ${name}; keep the photo consistent with that role.` : '',
    `Character vibe to reflect subtly: ${personaStyle}.`,
    customPrompt ? `Character profile to respect: ${customPrompt}.` : '',
  ].filter(Boolean)
}

const PHOTO_TYPE_CAPTIONS: Record<CharacterPhotoType, string> = {
  selfie_face: '好吧，只给你看一眼。',
  nail_hand: '手还没怎么摆好，随手给你看一下。',
  food_pov: '刚准备吃，拍得有点随意。',
  hair_back: '刚在弄头发，拍后面给你看一下。',
  desk_life: '就这样，随手拍一下。',
  outfit_mirror: '随手拍了一下，别看太仔细。',
}

const PHOTO_TYPE_DEFAULT_HINTS: Record<CharacterPhotoType, string> = {
  selfie_face:
    'a dim indoor private selfie moment in a cozy bedroom or small room, warm tiny string lights or soft background bokeh if natural',
  nail_hand:
    'a quick close-up of her hand near a nail salon table or small desk, with simple manicure details visible',
  food_pov:
    'an ordinary meal, coffee, milk tea, or takeaway on a table, photographed quickly from her point of view',
  hair_back:
    'a casual back-of-head or side-back hair photo near a salon mirror or bedroom mirror, mid-process and not fully posed',
  desk_life:
    'an ordinary desk, laptop, book, convenience-store shelf, bag, or room corner showing what she is doing right now',
  outfit_mirror:
    'a quick modest mirror outfit check in an ordinary room, photographed casually with an iPhone',
}

const PHOTO_TYPE_CONTEXT_SUMMARIES: Record<CharacterPhotoType, string> = {
  selfie_face: '一张近距离的随手自拍，能看到她的脸和当时的表情。',
  nail_hand: '一张手部或美甲近照，主要能看到手指、指甲和桌面细节。',
  food_pov: '一张吃喝视角的照片，主要能看到桌上的食物、饮料或餐具。',
  hair_back: '一张头发背面或侧后方照片，主要能看到头发状态，不是正脸。',
  desk_life: '一张生活快照，主要能看到桌面、电脑、书、便利店或房间角落。',
  outfit_mirror: '一张随手镜照，主要能看到当天穿搭和普通房间环境。',
}

function buildPhotoTypePrompt(photoType: CharacterPhotoType, hint: string): string[] {
  switch (photoType) {
    case 'nail_hand':
      return [
        'Photo type: close-up hand / nails snapshot, not a face selfie.',
        'Composition: one hand or both hands near a nail salon table or ordinary desk; fingers and nails are the main subject; face must not be visible.',
        'Details: realistic Chinese young-adult hand, natural skin texture, simple manicure tools or small table clutter if natural, casual iPhone framing, slightly imperfect crop.',
        `Scene: ${hint}. Keep it like a quick private-chat photo of her hand, not a commercial nail ad.`,
      ]
    case 'food_pov':
      return [
        'Photo type: everyday food / drink POV snapshot, not a face selfie.',
        'Composition: food, drink, chopsticks, cup, tray, table, or takeaway bag is the main subject; the person may be absent or only one hand appears; face must not be visible.',
        'Details: ordinary Chinese restaurant, cafe, takeaway, or home meal atmosphere; casual messy realism; not plated like a luxury food commercial.',
        `Scene: ${hint}. Keep it like she quickly sent what she is eating or drinking.`,
      ]
    case 'hair_back':
      return [
        'Photo type: hair / back-of-head snapshot, not a front-face selfie.',
        'Composition: back or side-back view of head and hair, salon mirror or bedroom mirror may appear; face should be hidden or only barely hinted, not recognizable from the front.',
        'Details: dark Chinese hair, believable casual hair styling process, clips or hair dryer if natural, phone held casually, slightly imperfect framing.',
        `Scene: ${hint}. Keep it like she is showing the hair result without fully showing her face.`,
      ]
    case 'desk_life':
      return [
        'Photo type: everyday life detail snapshot, not necessarily showing the person.',
        'Composition: desk, laptop, book, convenience-store shelf, bag, small objects, or room corner as the main subject; optional partial hand, sleeve, or shoulder; no posed face.',
        'Details: ordinary mainland China daily-life environment, private and slightly messy, casual phone-photo framing, believable low-effort snapshot.',
        `Scene: ${hint}. Keep it like proof of what she is doing right now.`,
      ]
    case 'outfit_mirror':
      return [
        'Photo type: modest mirror outfit snapshot.',
        'Composition: casual mirror photo, phone partly covering the face is acceptable; body framing should be everyday and non-sexual; do not make it a glamour pose.',
        'Details: casual Chinese young-adult styling, realistic room mirror, normal clothing, no cleavage emphasis, no lingerie impression.',
        `Scene: ${hint}. Keep it like a quick outfit check sent privately.`,
      ]
    case 'selfie_face':
    default:
      return [
        'Photo type: front-camera selfie with the recurring face visible.',
        'Aesthetic: pretty but believable Chinese internet-girl selfie, slightly moody and intimate, mild beauty-camera smoothing, natural makeup, clear eyes, soft dark hair, airy bangs or loose strands if suitable.',
        'Camera: iPhone front-camera selfie, arm-length framing, slightly high angle, very close face crop, head-and-shoulders or half-body crop, casual hand-held composition, face slightly off-center.',
        'Pose: relaxed private-chat expression, one hand resting near the lips or chin when natural, not smiling too hard, not posing like a model.',
        `Scene: ${hint}. Keep the selfie mood primary; the scene should only appear as a subtle real-life background detail.`,
      ]
  }
}

export function buildSelfieImagePrompt(
  userText: string,
  sceneId?: string,
  character?: SelfieImageCharacterContext,
  photoType: CharacterPhotoType = DEFAULT_PHOTO_TYPE,
): PromptResult {
  const error = getSelfieImageRequestError(userText)
  if (error) return { ok: false, error }

  const scene =
    (sceneId ? getLifePhotoScene(sceneId) : null) ??
    (isActivityPhotoRequest(userText) ? pickLifePhotoScene() : null)
  const requestedPhotoType = scene?.photoType ??
    (isCharacterPhotoType(photoType) ? photoType : DEFAULT_PHOTO_TYPE)
  const normalizedHint = normalizeSelfieImageHint(userText)
  const defaultHint = PHOTO_TYPE_DEFAULT_HINTS[requestedPhotoType]
  const hint =
    scene?.prompt ??
    (isSelfieImageRequest(userText)
      ? `${defaultHint}. User requested context: ${normalizedHint || requestedPhotoType}`
      : normalizedHint || defaultHint)
  const caption = scene?.caption ?? PHOTO_TYPE_CAPTIONS[requestedPhotoType]
  const contextSummary =
    scene?.contextSummary ?? PHOTO_TYPE_CONTEXT_SUMMARIES[requestedPhotoType]

  return {
    ok: true,
    caption,
    photoType: requestedPhotoType,
    contextSummary,
    prompt: [
      ...buildCharacterVisualPrompt(character, requestedPhotoType),
      'It should feel like a spontaneous everyday photo sent in a private chat, not a professional photoshoot.',
      'Lighting and image quality: dim indoor room or evening ambient light when possible, warm tiny string lights or soft background bokeh if it fits, underexposed shadows, low-resolution phone-photo feeling, mild blur, visible compression, slight grain, not crisp studio sharpness.',
      'The styling should feel like a real casual Chinese private-chat photo: black or dark-brown hair if hair appears, light everyday makeup if face appears, casual soft top if body appears, delicate accessories if appropriate, no western fashion shoot styling.',
      'The clothing must be casual, modest, everyday, and non-revealing; no cleavage emphasis, no lingerie impression.',
      ...buildPhotoTypePrompt(requestedPhotoType, hint),
      'Strict constraints: adult only, non-sexual, no nudity, no lingerie, no swimwear, no school uniform, no childlike features, no celebrity likeness, no ID documents, no watermark, no visible text, no border, no screenshot frame, no studio lighting, no cinematic lighting, no commercial influencer photoshoot, no glamour portrait, no heavy retouching, no perfect plastic skin, no Caucasian or Western facial features.',
    ].join('\n'),
  }
}

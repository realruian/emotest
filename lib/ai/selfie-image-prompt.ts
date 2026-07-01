import {
  isActivityPhotoRequest,
  isSelfieImageRequest,
  getSelfieImageRequestError,
  normalizeSelfieImageHint,
} from '@/lib/ai/selfie-image-guard'
import { getLifePhotoScene, pickLifePhotoScene } from '@/lib/ai/life-photo-scenes'
import type { AiGender, AiPersona } from '@/lib/types'

export interface SelfieImageCharacterContext {
  name?: string | null
  ai_persona?: AiPersona | null
  ai_gender?: AiGender | null
  ai_custom_prompt?: string | null
}

type PromptResult =
  | { ok: true; prompt: string; caption: string }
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

function buildCharacterVisualPrompt(character?: SelfieImageCharacterContext): string[] {
  const name = normalizeCharacterText(character?.name)
  const customPrompt = normalizeCharacterText(character?.ai_custom_prompt)
  const gender = inferGender(character)
  const subject =
    gender === 'male'
      ? 'one young adult Chinese man'
      : 'one young adult Chinese woman'
  const persona = character?.ai_persona ?? 'gentle'
  const personaStyle = PERSONA_VISUAL_STYLE[persona] ?? PERSONA_VISUAL_STYLE.gentle

  return [
    'Goal: a low-fi Chinese iPhone selfie with Xiaohongshu / Douyin internet-girl feeling, like a private photo casually sent in chat, not a formal portrait.',
    `Subject: ${subject}, ${ageHintFromPrompt(customPrompt)}.`,
    'The person must look like a young Chinese / East Asian Chinese woman or man living in mainland China, with contemporary Chinese internet-aesthetic styling.',
    'Age appearance must be young adult: no 30s look, no mature auntie styling, no elderly face, no obvious wrinkles, no heavy nasolabial folds, no grandma-like features.',
    'Aesthetic: pretty but believable Chinese internet-girl selfie, slightly moody and intimate, mild beauty-camera smoothing, natural makeup, clear eyes, soft dark hair, airy bangs or loose strands if suitable.',
    'Camera: iPhone front-camera selfie, arm-length framing, slightly high angle, very close face crop, head-and-shoulders or half-body crop, casual hand-held composition, face slightly off-center.',
    'Pose: relaxed private-chat expression, one hand resting near the lips or chin when natural, not smiling too hard, not posing like a model.',
    name ? `This is the recurring AI character named ${name}; keep the photo consistent with that role.` : '',
    `Character vibe to reflect subtly: ${personaStyle}.`,
    customPrompt ? `Character profile to respect: ${customPrompt}.` : '',
  ].filter(Boolean)
}

export function buildSelfieImagePrompt(
  userText: string,
  sceneId?: string,
  character?: SelfieImageCharacterContext,
): PromptResult {
  const error = getSelfieImageRequestError(userText)
  if (error) return { ok: false, error }

  const scene =
    (sceneId ? getLifePhotoScene(sceneId) : null) ??
    (isActivityPhotoRequest(userText) ? pickLifePhotoScene() : null)
  const normalizedHint = normalizeSelfieImageHint(userText)
  const genericSelfieHint =
    'a dim indoor private selfie moment in a cozy bedroom or small room, warm tiny string lights or soft background bokeh if natural'
  const hint =
    scene?.prompt ??
    (isSelfieImageRequest(userText)
      ? `${genericSelfieHint}. User requested context: ${normalizedHint || 'generic selfie'}`
      : normalizedHint || genericSelfieHint)
  const caption = scene?.caption ?? (isSelfieImageRequest(userText)
    ? '好吧，只给你看一眼。'
    : '刚拍了一张，给你看。')

  return {
    ok: true,
    caption,
    prompt: [
      ...buildCharacterVisualPrompt(character),
      'It should feel like a spontaneous everyday photo sent in a private chat, not a professional photoshoot.',
      'Lighting and image quality: dim indoor room or evening ambient light when possible, warm tiny string lights or soft background bokeh if it fits, underexposed shadows, low-resolution phone-photo feeling, mild blur, visible compression, slight grain, not crisp studio sharpness.',
      'The styling should feel like a real casual Chinese private selfie: black or dark-brown hair, light everyday makeup if female, casual soft top or loose sleeveless top if appropriate, delicate accessories if appropriate, no western fashion shoot styling.',
      'The clothing must be casual, modest, everyday, and non-revealing; no cleavage emphasis, no lingerie impression.',
      `Scene: ${hint}. Keep the selfie mood primary; the scene should only appear as a subtle real-life background detail.`,
      'Strict constraints: adult only, non-sexual, no nudity, no lingerie, no swimwear, no school uniform, no childlike features, no celebrity likeness, no ID documents, no watermark, no visible text, no border, no screenshot frame, no studio lighting, no cinematic lighting, no commercial influencer photoshoot, no glamour portrait, no heavy retouching, no perfect plastic skin, no Caucasian or Western facial features.',
    ].join('\n'),
  }
}

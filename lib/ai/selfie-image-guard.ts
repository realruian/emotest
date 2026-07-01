const IMAGE_REQUEST_RE =
  /(?:发|来|生成|给我|想看|看看).{0,10}(?:照片|自拍|图片|图)|(?:拍一张|拍张).{0,8}(?:照|照片|自拍|图)?|(?:自拍照|发张|来张)|\b(?:send|take|generate|make|show)\b.{0,30}\b(?:selfie|photo|picture|pic)\b/i

const ACTIVITY_PHOTO_REQUEST_RE =
  /你(?:现在)?在(?:干嘛|干吗|干啥|做什么|忙什么)|在(?:干嘛|干吗|干啥|做什么|忙什么)呢|现在(?:干嘛|干吗|干啥|做什么|忙什么)|忙啥呢|what are you doing|what're you doing|\bwyd\b/i

const UNSAFE_IMAGE_REQUEST_RE =
  /未成年|幼女|儿童|小孩|孩子|萝莉|初中|高中|学生|校服|少女|jk|minor|underage|child|kid|teen|schoolgirl|lolita|裸|色情|性爱|性感|大尺度|内衣|泳装|比基尼|露点|诱惑|擦边|私处|nsfw|nude|naked|sex|sexual|erotic|porn|lingerie|bikini|seductive|celebrity|明星|网红|真人|像.{0,8}(?:谁|明星|网红|演员|歌手|真人)/i

export function isSelfieImageRequest(text: string): boolean {
  return IMAGE_REQUEST_RE.test(text.trim())
}

export function isActivityPhotoRequest(text: string): boolean {
  return ACTIVITY_PHOTO_REQUEST_RE.test(text.trim())
}

export function isChatImageRequest(text: string): boolean {
  return isSelfieImageRequest(text) || isActivityPhotoRequest(text)
}

export function getSelfieImageRequestError(text: string): string | null {
  if (!UNSAFE_IMAGE_REQUEST_RE.test(text.trim())) return null
  return '只能生成成年女性、非露骨、非仿真人的生活自拍感照片。'
}

export function normalizeSelfieImageHint(text: string): string {
  return text
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
}

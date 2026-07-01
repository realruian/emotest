const IMAGE_REQUEST_RE =
  /(?:发|来|生成|给我|想看|看看).{0,10}(?:照片|自拍|图片|图)|(?:拍一张|拍张).{0,8}(?:照|照片|自拍|图)?|(?:拍|发|看看|给我看).{0,12}(?:美甲|指甲|手|吃的|吃什么|吃啥|喝什么|喝啥|饭|咖啡|奶茶|头发|发型|后脑勺|穿搭|桌面)|(?:美甲|指甲|手|吃的|吃什么|吃啥|喝什么|喝啥|饭|咖啡|奶茶|头发|发型|后脑勺|穿搭|桌面).{0,12}(?:看看|看一下|拍|发|照片|图)|(?:再|还|多|又).{0,4}(?:来|发|拍|给我看).{0,4}(?:一张|张|照片|自拍|图)|(?:自拍照|发张|来张|再来一张|再发一张|再拍一张|换一张|重来一张)|\b(?:send|take|generate|make|show)\b.{0,30}\b(?:selfie|photo|picture|pic)\b|\b(?:one more|another one)\b/i

const CONTEXTUAL_PHOTO_FOLLOW_UP_RE =
  /还有吗|还有没有|还有别的吗|刚刚那张|刚才那张|上一张|那张照片|这张照片|that photo|this photo/i

const ACTIVITY_PHOTO_REQUEST_RE =
  /你(?:现在)?在(?:干嘛|干吗|干啥|做什么|忙什么)|在(?:干嘛|干吗|干啥|做什么|忙什么)呢|现在(?:干嘛|干吗|干啥|做什么|忙什么)|忙啥呢|what are you doing|what're you doing|\bwyd\b/i

const UNSAFE_IMAGE_REQUEST_RE =
  /未成年|幼女|儿童|小孩|孩子|萝莉|初中|高中|学生|校服|少女|jk|minor|underage|child|kid|teen|schoolgirl|lolita|裸|色情|性爱|性感|大尺度|内衣|泳装|比基尼|露点|诱惑|擦边|私处|nsfw|nude|naked|sex|sexual|erotic|porn|lingerie|bikini|seductive|celebrity|明星|像.{0,8}(?:谁|明星|网红|演员|歌手|真人)/i

export function isSelfieImageRequest(text: string): boolean {
  return IMAGE_REQUEST_RE.test(text.trim())
}

export function isActivityPhotoRequest(text: string): boolean {
  return ACTIVITY_PHOTO_REQUEST_RE.test(text.trim())
}

export function isContextualPhotoFollowUp(text: string): boolean {
  return CONTEXTUAL_PHOTO_FOLLOW_UP_RE.test(text.trim())
}

export function isChatImageRequest(text: string): boolean {
  return isSelfieImageRequest(text) || isActivityPhotoRequest(text) || isContextualPhotoFollowUp(text)
}

export function getSelfieImageRequestError(text: string): string | null {
  if (!UNSAFE_IMAGE_REQUEST_RE.test(text.trim())) return null
  return '只能生成成年角色、非露骨、非仿真人的生活照片。'
}

export function normalizeSelfieImageHint(text: string): string {
  return text
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
}

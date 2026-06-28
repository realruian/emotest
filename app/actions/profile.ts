'use server'

import { generateObject } from 'ai'
import { z } from 'zod'
import { extractModel } from '@/lib/ai/model'
import { getAuthUser } from '@/lib/supabase/server'

/* about_me 合成结果：约束长度避免极端输出 */
const AboutMeSchema = z.object({
  about_me: z.string().max(400),
})

export interface OnboardingAnswers {
  /* 你是做什么的 / 身份（学生 / 产品经理 / 自由职业…） */
  identity: string
  /* 你喜欢什么 / 兴趣 */
  hobby: string
  /* 最近在意 / 困扰你的一件事 */
  recent: string
}

/**
 * 把注册引导第 3 步的 3 个回答合成为一段第一人称 about_me，存入 user_profiles。
 * 用户跳过（3 个都为空）时直接存空字符串，不浪费 AI 调用。
 * AI 失败时降级为分号拼接，确保用户不会因为模型问题被卡在引导页。
 */
export async function synthesizeAboutMe(answers: OnboardingAnswers): Promise<void> {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const identity = answers.identity.trim()
  const hobby = answers.hobby.trim()
  const recent = answers.recent.trim()
  const allEmpty = !identity && !hobby && !recent

  let aboutMe = ''

  if (!allEmpty) {
    try {
      const { object } = await generateObject({
        model: extractModel,
        schema: AboutMeSchema,
        prompt: `用户刚刚注册了一款情感陪伴产品，回答了 3 个引导问题，用来让 AI 陪伴一开始就认识 ta：

- 你是做什么的：${identity || '（没回答）'}
- 你喜欢什么：${hobby || '（没回答）'}
- 最近在意的一件事：${recent || '（没回答）'}

请把这些回答合成为一段第一人称的自我描述，要点：
- 用"我..."开头，第一人称口语化
- 自然连贯，不要列点 / 不要小标题 / 不要"以下是我的自我描述"这种话
- 50-150 字之间，简洁不啰嗦
- 只用用户实际回答的信息，**绝不编造**（没说住哪就不要写住哪、没说几岁就不要写年龄）
- 没回答的项跳过，不要硬凑
- 不要赞美或评价用户，只是平实地把信息组织起来

只输出 about_me 文本本身。`,
      })
      aboutMe = object.about_me.trim()
    } catch (e) {
      console.error('[synthesizeAboutMe] AI 合成失败，降级为原文拼接:', e)
      /* 降级：把非空回答用分号串起来，长度截到 300，不让用户卡在引导 */
      aboutMe = [identity, hobby, recent].filter(Boolean).join('；').slice(0, 300)
    }
  }

  const { data, error } = await supabase
    .from('user_profiles')
    .upsert({ id: user.id, about_me: aboutMe }, { onConflict: 'id' })
    .select('about_me')

  if (error) throw new Error(error.message)
  if (!data || data.length === 0) throw new Error('no-row-affected')
}

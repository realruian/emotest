/**
 * 模型配置 — 唯一需要修改的地方
 * 更换模型或 provider 只改这一个文件
 */
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'

const openrouter = createOpenAICompatible({
  name: 'openrouter',
  apiKey: process.env.OPENROUTER_API_KEY!,
  baseURL: 'https://openrouter.ai/api/v1',
})

/* 主对话模型 */
export const chatModel = openrouter('moonshotai/kimi-k2.5')

/* 记忆提炼模型（同款，结构化输出对 k2.5 足够） */
export const extractModel = openrouter('moonshotai/kimi-k2.5')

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

/* 主对话模型：保持纯模型路由，避免 :online 插件触发更严格的 OpenRouter 隐私/护栏过滤。 */
export const chatModel = openrouter('moonshotai/kimi-k2.5')

/* 记忆提炼模型不需要联网，保持纯模型 */
export const extractModel = openrouter('moonshotai/kimi-k2.5')

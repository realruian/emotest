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

/* 主对话模型：:online suffix 启用 OpenRouter 的 Exa 联网搜索插件，
   每条用户消息后台自动检索相关网页注入上下文，让 AI 不再"过时"。
   成本：每次约 $0.005 + 额外检索 prompt tokens。 */
export const chatModel = openrouter('moonshotai/kimi-k2.5:online')

/* 记忆提炼模型不需要联网，保持纯模型 */
export const extractModel = openrouter('moonshotai/kimi-k2.5')

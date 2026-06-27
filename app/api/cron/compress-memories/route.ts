import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/*
 * 后台记忆清理（cognitive compression MVP）
 * ─────────────────────────────────────────
 * 触发：Vercel Cron 每天凌晨 3 点（UTC）调用本路由
 * 认证：Vercel Cron 会带 Authorization: Bearer <CRON_SECRET> header
 * 权限：用 service_role key 绕过 RLS，统一遍历所有用户
 *
 * 清理规则（纯 SQL，不依赖 LLM，安全且可预测）：
 *   1. 删 importance < 4 的残留（理论上 extractMemory 阈值过滤已经挡掉，
 *      但历史数据 / 阈值变化时可能留下，这里兜底）
 *   2. 删 90 天以上 + importance < 7 的 event（一次性事件褪色）
 *   3. 把 60 天没更新的 state 改为 event（过期状态变成历史事件）
 *   4. fact 永远不动（核心事实是命脉）
 *
 * 未来升级方向（不在本期）：
 *   - LLM 跑相似记忆合并（"用户喜欢川菜 + 用户上次吃了川菜" → 合成一条）
 *   - 按用户分批处理避免单次跑太久
 *   - 引入"褪色"机制：importance 随时间递减而不是直接删
 */

export const runtime = 'nodejs'
export const maxDuration = 60

/* 用 service_role client 绕过 RLS，cron 是系统级任务不属于任何用户 */
function createAdminClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: { getAll: () => [], setAll: () => {} },
    },
  )
}

export async function GET(req: Request) {
  /* Vercel Cron 会在生产环境自动带这个 header；本地调用时也用同一 secret */
  const auth = req.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET}`
  if (!process.env.CRON_SECRET || auth !== expected) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createAdminClient()
  const stats = { lowImportance: 0, oldEvents: 0, staleStates: 0, errors: [] as string[] }

  /* ── 1. 删 importance < 4 的残留 ── */
  {
    const { data, error } = await supabase
      .from('memories')
      .delete()
      .lt('importance', 4)
      .select('id')
    if (error) stats.errors.push(`lowImportance: ${error.message}`)
    else stats.lowImportance = data?.length ?? 0
  }

  /* ── 2. 删 90 天以上 + importance < 7 的 event ── */
  {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 90)
    const { data, error } = await supabase
      .from('memories')
      .delete()
      .eq('memory_type', 'event')
      .lt('importance', 7)
      .lt('created_at', cutoff.toISOString())
      .select('id')
    if (error) stats.errors.push(`oldEvents: ${error.message}`)
    else stats.oldEvents = data?.length ?? 0
  }

  /* ── 3. 把 60 天没更新的 state 改为 event ── */
  {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 60)
    const { data, error } = await supabase
      .from('memories')
      .update({ memory_type: 'event' })
      .eq('memory_type', 'state')
      .lt('updated_at', cutoff.toISOString())
      .select('id')
    if (error) stats.errors.push(`staleStates: ${error.message}`)
    else stats.staleStates = data?.length ?? 0
  }

  console.log('[cron/compress-memories]', stats)
  return NextResponse.json({ ok: stats.errors.length === 0, ...stats })
}

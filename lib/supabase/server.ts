import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { cache } from 'react'

/** 服务端 Supabase client（Server Components / Route Handlers / Server Actions 使用） */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            /* Server Component 中 set 会报错，可忽略 */
          }
        },
      },
    },
  )
}

/**
 * 获取当前登录用户（同一请求内只打一次）。
 *
 * 实现细节：
 * - 使用 `getClaims()` 而非 `getUser()`。前者在项目启用非对称签名密钥后，
 *   会用 WebCrypto + 缓存的 JWKS endpoint 在本地验证 JWT，省掉一次远端 RTT。
 * - 用 React cache() 包裹：同一请求内多次调用只跑一次（layout + page 不重复）。
 * - 返回 `{ id, email }` 形状的轻量 user，兼容原 page 调用方式。
 */
export const getCachedUser = cache(async () => {
  const supabase = await createClient()
  return resolveUser(supabase)
})

/**
 * Route Handlers / Server Actions 用的非缓存版本。
 * 这些场景不在 RSC render 上下文里，React cache() 不会去重，所以单独提供。
 */
export async function getAuthUser() {
  const supabase = await createClient()
  return resolveUser(supabase)
}

/** 共享逻辑：从 supabase client 解出 user。 */
async function resolveUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  const user = claims
    ? { id: claims.sub, email: claims.email ?? '' }
    : null
  return { supabase, user }
}

/** 使用 service_role 的管理端 client（绕过 RLS，仅在 Server Actions 中用） */
export async function createAdminClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            /* 同上 */
          }
        },
      },
    },
  )
}

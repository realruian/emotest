import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  /*
   * 用 getClaims() 替代 getUser()：
   * - 非对称签名密钥下，JWT 在本地用 WebCrypto + 缓存 JWKS 验证，免去远端 Auth RTT。
   * - 对称密钥项目会自动 fallback 到等价于 getUser 的远端调用，行为不变。
   * - proxy 在每个请求都跑，省掉这一刀对体感切换速度影响最大。
   */
  const { data: claimsData } = await supabase.auth.getClaims()
  const user = claimsData?.claims ?? null

  const { pathname } = request.nextUrl

  /* 未登录访问受保护页面 → 跳到登录。豁免：/（落地页）、/auth */
  if (!user && pathname !== '/' && !pathname.startsWith('/auth')) {
    return NextResponse.redirect(new URL('/auth', request.url))
  }

  /* 已登录访问登录页 → 跳到聊天 */
  if (user && pathname.startsWith('/auth')) {
    return NextResponse.redirect(new URL('/chat', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

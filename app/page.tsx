import { createClient } from '@/lib/supabase/server'
import { Landing } from '@/components/landing/landing'

/* 根路由：始终渲染官网（公开、可分享）；登录态只用于切换 CTA 文案与跳转目标 */
export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return <Landing isAuthed={!!user} />
}

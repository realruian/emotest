import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Landing } from '@/components/landing/landing'

/* 根路由：已登录直接跳 /chat，未登录渲染产品介绍页（公开，可分享） */
export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/chat')
  return <Landing />
}

import { redirect } from 'next/navigation'

/* 根路由直接跳 /chat，middleware 会处理未登录情况 */
export default function Home() {
  redirect('/chat')
}

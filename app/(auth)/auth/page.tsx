import { Suspense } from 'react'
import { AuthForm } from '@/components/auth/auth-form'

/* AuthForm 内部用了 useSearchParams 读取 ?mode= 参数，
   Next 16 要求这类客户端组件必须包在 Suspense 里才能通过静态预渲染。 */
export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  )
}

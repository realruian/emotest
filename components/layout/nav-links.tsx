'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ShareButton } from './share-button'

const links = [
  { href: '/chat', label: '对话' },
  { href: '/memory', label: '记忆档案' },
  { href: '/settings', label: '设置' },
]

/**
 * 顶部 nav 链接组：当前路由匹配的项加粗 + 底部小指示线
 * （沿用 BottomTabBar 的指示线设计，确保运动语言一致）
 */
export function NavLinks() {
  const pathname = usePathname()
  const router = useRouter()

  return (
    <nav className="flex items-center gap-5 sm:gap-7">
      {links.map(({ href, label }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            onFocus={() => router.prefetch(href)}
            onMouseEnter={() => router.prefetch(href)}
            onTouchStart={() => router.prefetch(href)}
            className={cn(
              'relative text-sm transition-colors duration-micro ease-soft',
              active ? 'font-medium text-text' : 'text-muted hover:text-text',
            )}
          >
            {label}
            {/* 底部指示线 */}
            <span
              className={cn(
                'corner-smooth absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] rounded-full bg-text transition-all duration-small ease-spring',
                active ? 'w-5 opacity-100' : 'w-0 opacity-0',
              )}
            />
          </Link>
        )
      })}
      <ShareButton />
    </nav>
  )
}

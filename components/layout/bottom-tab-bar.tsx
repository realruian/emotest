'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const tabs = [
  {
    href: '/chat',
    label: '聊天',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill={active ? 'currentColor' : 'none'} />
      </svg>
    ),
  },
  {
    href: '/settings',
    label: '我的',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" fill={active ? 'currentColor' : 'none'} />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
      </svg>
    ),
  },
]

export function BottomTabBar() {
  const pathname = usePathname()

  return (
    <nav className="flex border-t border-border bg-surface/95 backdrop-blur-sm">
      {tabs.map(({ href, label, icon }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-1 py-3 text-xs transition-colors duration-small',
              active ? 'text-accent' : 'text-muted hover:text-text',
            )}
          >
            {/* 顶部激活指示条 */}
            <span
              className={cn(
                'corner-smooth absolute top-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-accent transition-all duration-small',
                active ? 'w-8 opacity-100' : 'w-0 opacity-0',
              )}
            />
            {icon(active)}
            <span className={cn('transition-all duration-small', active ? 'font-medium' : 'font-normal')}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

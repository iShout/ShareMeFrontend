'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Badge, Button } from 'antd'
import { BellOutlined, DeepSeekFilled } from '@ant-design/icons'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { DiscoverIcon } from '@/components/icons/discover-icon'
import { PublishIcon } from '@/components/icons/publish-icon'
import { UserIcon } from '@/components/icons/user-icon'
import { useNotificationReadState } from '@/app/(business)/notifications/notification-read-state'

export function BusinessNav({ onLogout }: { onLogout: () => void }) {
  const pathname = usePathname()
  const { session, openAuth } = useAuth()
  const isAuthenticated = session.status === AuthSessionStatus.Authenticated
  const { unreadCounts } = useNotificationReadState()
  const hasUnreadNotifications = Object.values(unreadCounts).some((count) => count > 0)

  const navList = [
    { href: '/post', label: '发现', icon: DiscoverIcon },
    { href: '/post/new', label: '发布', icon: PublishIcon },
    { href: '/ai-chat', label: 'AI', icon: DeepSeekFilled },
    { href: '/notifications', label: '通知', icon: BellOutlined },
  ]
  if (isAuthenticated) {
    navList.push({
      href: '/user',
      label: session.user.nickname!,
      icon: UserIcon,
    })
  }

  return (
    <nav
      aria-label="主导航"
      className="flex w-full flex-1 flex-col flex-nowrap items-stretch gap-3"
    >
      {navList.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onNavigate={(event) => {
            if (!isAuthenticated && (href === '/post/new' || href === '/ai-chat')) {
              event.preventDefault()
              openAuth('login')
            }
          }}
          className="flex items-center gap-4 rounded-2xl px-4 py-4 text-4 text-foreground hover:bg-navigation-hover hover:no-underline aria-[current=page]:bg-primary-hover aria-[current=page]:text-accent"
          aria-current={
            pathname === href ||
            (pathname.startsWith(`${href}/`) &&
              !(
                href === '/post' &&
                (pathname === '/post/new' || pathname.startsWith('/post/new/'))
              ))
              ? 'page'
              : undefined
          }
        >
          {href === '/user' && isAuthenticated ? (
            <Image
              src={session.avatar}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="size-6 shrink-0 rounded-full object-cover"
            />
          ) : (
            <Icon aria-hidden="true" className="size-5 shrink-0 [&>svg]:size-full" />
          )}
          {href === '/notifications' ? (
            <Badge dot={hasUnreadNotifications} color="var(--primary)" offset={[4, 0]} className="text-inherit [font:inherit]">
              <span>
                {label}
                {hasUnreadNotifications && <span className="sr-only">，有未读通知</span>}
              </span>
            </Badge>
          ) : (
            <span>{label}</span>
          )}
        </Link>
      ))}
      {session.status !== AuthSessionStatus.Loading && (
        <Button
          type="primary"
          size="large"
          className="mt-auto w-full rounded-3xl"
          onClick={isAuthenticated ? onLogout : () => openAuth('login')}
        >
          {isAuthenticated ? '退出账号' : '登录'}
        </Button>
      )}
    </nav>
  )
}

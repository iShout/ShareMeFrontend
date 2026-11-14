'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Button } from 'antd'
import { DeepSeekFilled } from '@ant-design/icons'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { DiscoverIcon } from '@/components/icons/discover-icon'
import { PublishIcon } from '@/components/icons/publish-icon'
import { UserIcon } from '@/components/icons/user-icon'

export function BusinessNav({ onLogout }: { onLogout: () => void }) {
  const pathname = usePathname()
  const { session, openAuth } = useAuth()
  const isAuthenticated = session.status === AuthSessionStatus.Authenticated

  const navList = [
    { href: '/post', label: '发现', icon: DiscoverIcon },
    { href: '/post/new', label: '发布', icon: PublishIcon },
    { href: '/ai-chat', label: 'AI', icon: DeepSeekFilled },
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
            if (
              href === '/post/new' &&
              !isAuthenticated
            ) {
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
          <span>{label}</span>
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

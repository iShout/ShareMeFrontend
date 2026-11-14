'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { BrandLogo } from '@/components/ui/brand-logo'
import { BusinessNav } from './business-nav'

export function BusinessLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { session, openAuth, logout } = useAuth()
  const skipPublishLogin = useRef(false)
  const isChatRoute = pathname === '/ai-chat' || pathname.startsWith('/ai-chat/')
  const isPublishRoute =
    pathname === '/post/new' || pathname.startsWith('/post/new/')
  const blocked =
    isPublishRoute && session.status !== AuthSessionStatus.Authenticated

  useEffect(() => {
    if (!isPublishRoute) skipPublishLogin.current = false
    if (!blocked || session.status === AuthSessionStatus.Loading) return

    // 处理直接访问或刷新；不记录原路由，登录后也不自动返回。
    router.replace('/post')
    if (!skipPublishLogin.current) openAuth('login')
  }, [blocked, isPublishRoute, session.status, router, openAuth])

  function handleLogout() {
    skipPublishLogin.current = isPublishRoute
    logout()
    if (pathname === '/user') router.replace('/post')
  }

  return (
    <div className="flex min-h-dvh">
      <header className="app-header sticky top-0 h-dvh w-60 shrink-0 self-start overflow-y-auto">
        <Link className="brand mb-12" href="/post" aria-label="ShareMe 首页">
          <BrandLogo alt="" />
        </Link>
        <BusinessNav onLogout={handleLogout} />
      </header>
      <main data-chat={isChatRoute} className="min-w-0 flex-1 border-s border-divider bg-background p-10 data-[chat=true]:p-0">
        {blocked ? null : children}
      </main>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { BrandLogo } from '@/components/ui/brand-logo'
import { BusinessNav } from './business-nav'

export function BusinessLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { session, openAuth } = useAuth()
  const isPublishRoute =
    pathname === '/post/new' || pathname.startsWith('/post/new/')
  const blocked =
    isPublishRoute && session.status !== AuthSessionStatus.Authenticated

  useEffect(() => {
    if (!blocked || session.status === AuthSessionStatus.Loading) return

    // 处理直接访问或刷新；不记录原路由，登录后也不自动返回。
    router.replace('/post')
    openAuth('login')
  }, [blocked, session.status, router, openAuth])

  return (
    <div className="flex h-screen">
      <header className="app-header w-60">
        <Link className="brand mb-12" href="/post" aria-label="ShareMe 首页">
          <BrandLogo alt="" />
        </Link>
        <div className="w-full flex-1">
          <BusinessNav />
        </div>
      </header>
      <main className="flex-1 self-stretch bg-white p-10">
        {blocked ? null : children}
      </main>
    </div>
  )
}

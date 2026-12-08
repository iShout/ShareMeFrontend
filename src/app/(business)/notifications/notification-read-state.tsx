'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getNotifications, notificationCategory, streamNotifications, type NotificationCategory } from '@/api/notifications'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { getAccessToken } from '@/lib/auth/token'
import type { CurrentUser } from '@/types/auth'

const initialVersions = { comments: 0, 'likes-and-saves': 0, follows: 0 }

type NotificationReadState = {
  unreadCounts: Record<NotificationCategory, number>
  versions: Record<NotificationCategory, number>
  refresh: (category?: NotificationCategory) => void
}

const NotificationReadContext = createContext<NotificationReadState | null>(null)

export function NotificationReadProvider({ children }: { children: ReactNode }) {
  const { session: { user } } = useAuth()
  const [versions, setVersions] = useState(initialVersions)
  const refresh = useCallback((category?: NotificationCategory) => {
    setVersions((current) => category
      ? { ...current, [category]: current[category] + 1 }
      : {
          comments: current.comments + 1,
          'likes-and-saves': current['likes-and-saves'] + 1,
          follows: current.follows + 1,
        },
    )
  }, [])

  const unreadCounts = {
    comments: useUnreadCount('comments', user, versions.comments),
    'likes-and-saves': useUnreadCount('likes-and-saves', user, versions['likes-and-saves']),
    follows: useUnreadCount('follows', user, versions.follows),
  }

  useEffect(() => {
    if (!user) return

    const controller = new AbortController()
    let retry: ReturnType<typeof setTimeout>
    function connect() {
      void streamNotifications({
        onReady: () => refresh(),
        onNotification: ({ type }) => refresh(notificationCategory[type]),
      }, controller.signal)
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted && getAccessToken()) retry = setTimeout(connect, 2_000)
        })
    }
    connect()

    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [user, refresh])

  return (
    <NotificationReadContext.Provider value={{ unreadCounts, versions, refresh }}>
      {children}
    </NotificationReadContext.Provider>
  )
}

export function useNotificationReadState() {
  const context = useContext(NotificationReadContext)
  if (!context) throw new Error('useNotificationReadState 必须在 NotificationReadProvider 内部使用')
  return context
}

function useUnreadCount(category: NotificationCategory, user: CurrentUser | null, version: number) {
  const [result, setResult] = useState<{ user: CurrentUser; count: number }>()

  useEffect(() => {
    if (!user) return

    const controller = new AbortController()
    const options = { signal: controller.signal, showErrorMessage: false }

    async function loadUnreadCount() {
      const unread = new Set<number>()
      // Java 分页响应没有未读总数，逐页读取 readAt 汇总。
      for (let page = 1, totalPages = 1; page <= totalPages; page++) {
        const response = await getNotifications(category, page, options)
        totalPages = response.totalPages
        for (const item of response.items) {
          if (item.readAt === null) unread.add(item.notificationId)
        }
      }
      return unread.size
    }

    void loadUnreadCount()
      .then((count) => {
        if (!controller.signal.aborted) setResult({ user, count })
      })
      .catch(() => {})

    return () => controller.abort()
  }, [category, user, version])

  return result?.user === user ? result.count : 0
}

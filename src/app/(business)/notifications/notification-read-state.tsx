'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  getUnreadNotifications,
  notificationCategory,
  streamNotifications,
  type NotificationCategory,
  type UnreadNotifications,
} from '@/api/notifications'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { getAccessToken } from '@/lib/auth/token'
import type { CurrentUser } from '@/types/auth'

const initialVersions = { comments: 0, 'likes-and-saves': 0, follows: 0 }
const emptyUnread = { total: 0, comments: 0, likesAndSaves: 0, follows: 0 }

type NotificationReadState = {
  unread: UnreadNotifications
  versions: Record<NotificationCategory, number>
  refresh: (category?: NotificationCategory) => void
}

const NotificationReadContext = createContext<NotificationReadState | null>(null)

export function NotificationReadProvider({ children }: { children: ReactNode }) {
  const { session: { user } } = useAuth()
  const [versions, setVersions] = useState(initialVersions)
  const [unreadResult, setUnreadResult] = useState<{ user: CurrentUser; counts: UnreadNotifications }>()
  const unread = unreadResult?.user === user ? unreadResult.counts : emptyUnread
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

  useEffect(() => {
    if (!user) return

    const controller = new AbortController()
    void getUnreadNotifications({ signal: controller.signal, showErrorMessage: false })
      .then((counts) => {
        if (!controller.signal.aborted) setUnreadResult({ user, counts })
      })
      .catch(() => {})

    return () => controller.abort()
  }, [user, versions])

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
    <NotificationReadContext.Provider value={{ unread, versions, refresh }}>
      {children}
    </NotificationReadContext.Provider>
  )
}

export function useNotificationReadState() {
  const context = useContext(NotificationReadContext)
  if (!context) throw new Error('useNotificationReadState 必须在 NotificationReadProvider 内部使用')
  return context
}

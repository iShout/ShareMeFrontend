import { getAccessToken, invalidateSession } from '@/lib/auth/token'
import { httpRequest, type RequestOptions } from '@/lib/http'
import type { PageResponse } from '@/types/common'

export type NotificationCategory = 'comments' | 'likes-and-saves' | 'follows'

export type UnreadNotifications = {
  total: number
  comments: number
  likesAndSaves: number
  follows: number
}

type NotificationEvent = {
  notificationId: number
  recipientId: number
  actorId: number
  actorNickname: string | null
  actorAvatarUrl: string | null
  commentId: number | null
  commentContent: string | null
} & (
  | { type: 'USER_FOLLOWED'; postId: null }
  | { type: 'POST_COMMENT' | 'POST_LIKE' | 'POST_SAVE'; postId: number }
)

export type Notification = NotificationEvent & {
  createdAt: string
  readAt: string | null
}

export const notificationCategory = {
  POST_COMMENT: 'comments',
  POST_LIKE: 'likes-and-saves',
  POST_SAVE: 'likes-and-saves',
  USER_FOLLOWED: 'follows',
} as const satisfies Record<NotificationEvent['type'], NotificationCategory>

export const getNotifications = (category: NotificationCategory, page = 1, options?: RequestOptions) =>
  httpRequest<PageResponse<Notification>>(`/notifications/${category}`, { page }, options)

export const getUnreadNotifications = (options?: RequestOptions) =>
  httpRequest<UnreadNotifications>('/notifications/unread', undefined, options)

export const markNotificationRead = (id: number) =>
  httpRequest<void>(`/notifications/${id}/read`, undefined, { method: 'PATCH' })

export const markAllNotificationsRead = () =>
  httpRequest<void>('/notifications/readAll', undefined, { method: 'PATCH' })

export async function streamNotifications(
  callbacks: { onReady: () => void; onNotification: (notification: NotificationEvent) => void },
  signal: AbortSignal,
) {
  const token = getAccessToken()
  if (!token) return

  const response = await fetch('/notifications/stream', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
    cache: 'no-store',
    signal,
  })
  if (response.status === 401) invalidateSession(token)
  if (!response.ok || !response.body) throw new Error(`通知流连接失败（${response.status}）`)

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let pending = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return

      // 一个 SSE 事件可能跨多个网络块。
      const messages = (pending + value).split(/\r?\n\r?\n/)
      pending = messages.pop() ?? ''
      for (const message of messages) {
        const lines = message.split(/\r?\n/)
        const event = lines.find((line) => line.startsWith('event:'))?.slice(6).trim()
        if (event === 'ready') callbacks.onReady()
        if (event === 'notification.created') {
          const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5)).join('\n')
          callbacks.onNotification(JSON.parse(data) as NotificationEvent)
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

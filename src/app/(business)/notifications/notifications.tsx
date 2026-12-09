'use client'

import { useEffect, useState } from 'react'
import { Badge, Button, Empty, Pagination, Skeleton, Tabs } from 'antd'
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
  type NotificationCategory,
} from '@/api/notifications'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import type { PageResponse } from '@/types/common'
import { NotificationItem } from './notification-item'
import { useNotificationReadState } from './notification-read-state'

const tabs = [
  { key: 'comments', countKey: 'comments', label: '评论' },
  { key: 'likes-and-saves', countKey: 'likesAndSaves', label: '点赞和收藏' },
  { key: 'follows', countKey: 'follows', label: '新增关注' },
] as const

export function Notifications() {
  const { session, openAuth } = useAuth()
  const { unread, refresh } = useNotificationReadState()
  const [category, setCategory] = useState<NotificationCategory>('comments')
  const [markingAll, setMarkingAll] = useState(false)

  async function markAllRead() {
    setMarkingAll(true)
    try {
      await markAllNotificationsRead()
      refresh()
    } catch {
      // 请求层会显示失败提示。
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <section className="mx-auto max-w-190" aria-labelledby="notifications-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 id="notifications-heading" className="m-0">通知</h1>
        {unread.total > 0 && (
          <Button type="text" className="text-accent" loading={markingAll} onClick={markAllRead}>
            全部标为已读
          </Button>
        )}
      </div>
      {session.status === AuthSessionStatus.Loading ? (
        <NotificationListSkeleton />
      ) : session.status === AuthSessionStatus.Authenticated ? (
        <Tabs
          activeKey={category}
          onChange={(key) => setCategory(key as NotificationCategory)}
          size="large"
          tabBarGutter={8}
          classNames={{ item: 'rounded-full [&.ant-tabs-tab-active]:bg-primary-hover [&.ant-tabs-tab-active]:font-semibold' }}
          styles={{
            header: { marginBottom: 0, paddingBottom: 12 },
            item: { padding: '8px 18px' },
            indicator: { display: 'none' },
          }}
          items={tabs.map(({ key, countKey, label }) => ({
            key,
            label: (
              <Badge
                count={unread[countKey]}
                size="small"
                color="var(--primary)"
                offset={[7, 1]}
                className="text-inherit [font:inherit]"
              >
                {label}
              </Badge>
            ),
            children: key === category && <NotificationList key={`${session.user.id}:${key}`} category={key} />,
          }))}
        />
      ) : (
        <Empty className="py-10" image={Empty.PRESENTED_IMAGE_SIMPLE} description="登录后查看通知">
          <Button type="primary" onClick={() => openAuth('login')}>登录</Button>
        </Empty>
      )}
    </section>
  )
}

function NotificationListSkeleton() {
  return (
    <div className="divide-y divide-divider" role="status" aria-label="正在加载通知" aria-busy="true">
      {[1, 2, 3].map((row) => (
        <div key={row} className="py-5">
          <Skeleton active avatar={{ size: 44 }} title={{ width: 96 }} paragraph={{ rows: 2, width: [180, 132] }} />
        </div>
      ))}
    </div>
  )
}

function NotificationList({ category }: { category: NotificationCategory }) {
  const { versions, refresh } = useNotificationReadState()
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<{ page: number; data?: PageResponse<Notification> }>()
  const version = versions[category]

  useEffect(() => {
    const controller = new AbortController()
    void getNotifications(category, page, { signal: controller.signal, showErrorMessage: false })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ page, data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ page })
      })
    return () => controller.abort()
  }, [category, page, version])

  async function markRead(notification: Notification) {
    if (notification.readAt !== null) return
    try {
      await markNotificationRead(notification.notificationId)
      refresh(category)
    } catch {
      // 请求层会显示失败提示。
    }
  }

  if (result?.page !== page) return <NotificationListSkeleton />
  if (!result.data) {
    return (
      <Empty className="py-10" image={Empty.PRESENTED_IMAGE_SIMPLE} description="通知加载失败">
        <Button onClick={() => {
          setResult(undefined)
          refresh(category)
        }}>
          重试
        </Button>
      </Empty>
    )
  }

  const { items, size, total } = result.data
  if (items.length === 0) return <Empty className="py-10" image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无通知" />

  return (
    <>
      <ul className="m-0 list-none p-0">
        {items.map((notification) => (
          <NotificationItem
            key={notification.notificationId}
            notification={notification}
            onRead={() => { void markRead(notification) }}
          />
        ))}
      </ul>
      <Pagination
        className="mt-5"
        align="center"
        current={page}
        pageSize={size}
        total={total}
        hideOnSinglePage
        showSizeChanger={false}
        onChange={setPage}
      />
    </>
  )
}

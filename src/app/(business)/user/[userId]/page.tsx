'use client'

import { use, useCallback, useEffect, useState } from 'react'
import { notFound } from 'next/navigation'
import { CheckOutlined } from '@ant-design/icons'
import { Button, ConfigProvider, Image } from 'antd'
import { getPostsList } from '@/api/post'
import { getUserDetail } from '@/api/user'
import { useAuth, useRequireAuth } from '@/features/auth/hooks/use-auth'
import {
  DEFAULT_AVATAR_URL,
  getAvatarImageUrl,
} from '@/features/auth/lib/avatar'
import { AuthSessionStatus } from '@/features/auth/types'
import PostFeed from '@/features/post/components/post-feed'
import { HttpError, type RequestOptions } from '@/lib/http'
import type { PageRequest } from '@/types/common'
import type { UserDetailResponse } from '@/types/user'
import { followUser, unfollowUser } from '@/api/user'

export default function Page({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const { userId } = use(params)
  const id = Number(userId)
  if (!/^[1-9]\d*$/.test(userId) || !Number.isSafeInteger(id)) notFound()

  return <PublicUserProfile key={userId} userId={id} />
}

function PublicUserProfile({ userId }: { userId: number }) {
  const { session } = useAuth()
  const requireAuth = useRequireAuth()
  const viewerId = session.user?.id
  const [profileResult, setProfileResult] = useState<{
    profile: UserDetailResponse
    viewerId: number | undefined
  }>()
  const profile = profileResult?.profile
  const [loadError, setLoadError] = useState('')
  const loadNotes = useCallback(
    (pagination: PageRequest, options?: RequestOptions) =>
      getPostsList({ ...pagination, userId }, options),
    [userId],
  )

  useEffect(() => {
    let active = true
    getUserDetail(userId)
      .then((profile) => {
        if (!active) return
        setProfileResult({ profile, viewerId })
        setLoadError('')
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof HttpError && error.status === 404
              ? '该用户不存在'
              : '用户资料加载失败',
          )
        }
      })

    return () => {
      active = false
    }
  }, [userId, viewerId])

  if (loadError) {
    return (
      <p className="mt-15 text-center" role="alert">
        {loadError}
      </p>
    )
  }

  const name = profile?.nickname || profile?.username || `用户 ${userId}`
  const showFollow =
    profileResult &&
    profileResult.viewerId === viewerId &&
    session.status !== AuthSessionStatus.Loading &&
    viewerId !== userId
  const isFollowing = profile?.isFollowing === true

  async function toggleFollow() {
    if (!requireAuth()) return
    const isFollowing = profile?.isFollowing

    isFollowing ? await unfollowUser(userId) : await followUser(userId)

    setProfileResult(
      (current) =>
        current && {
          ...current,
          profile: {
            ...current.profile,
            isFollowing: !current.profile.isFollowing,
          },
        },
    )
  }

  return (
    <div className="flex flex-col justify-center">
      <div className="mt-15 mb-4 flex justify-center gap-10">
        <div className="size-45 shrink-0">
          <Image
            src={getAvatarImageUrl(`/user/${userId}/avatar`)}
            fallback={DEFAULT_AVATAR_URL}
            alt={`${name}的头像`}
            width={180}
            height={180}
            classNames={{
              root: 'overflow-hidden rounded-full',
              image: 'object-cover',
            }}
          />
        </div>

        <div className="flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="mb-0 text-[32px] font-bold text-[#526071]">
              {name}
            </h1>
            {showFollow && (
              <ConfigProvider theme={{ token: { colorPrimary: '#da4f49' } }}>
                <Button
                  type="primary"
                  shape="round"
                  size="large"
                  ghost={isFollowing}
                  icon={isFollowing ? <CheckOutlined /> : undefined}
                  className="w-28 shrink-0"
                  onClick={toggleFollow}
                >
                  {isFollowing ? '已关注' : '关注'}
                </Button>
              </ConfigProvider>
            )}
          </div>
          <p className="text-[13px]">用户名：{profile?.username || '—'}</p>
          <p>{profile ? profile.bio || '还没有简介' : '—'}</p>
          <div className="flex flex-wrap gap-x-4">
            <p>{profile?.followings ?? '—'} 关注</p>
            <p>{profile?.followers ?? '—'} 粉丝</p>
          </div>
        </div>
      </div>

      {profile && (
        <PostFeed loadPage={loadNotes} label="笔记" emptyText="暂无笔记" />
      )}
    </div>
  )
}

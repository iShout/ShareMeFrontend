'use client'

import { useState } from 'react'
import { Image, Skeleton } from 'antd'
import UserTag from '@/components/ui/user-tag'
import type { UserResponse } from '@/types/user'
import type { PostPreviewData } from '@/types/post'
import { HeartOutlined, HeartFilled } from '@ant-design/icons'
import usePostDetail from '../hooks/use-post-detail'

export const POST_PLACEHOLDER = '/preview-placeholder.jpg'
const PREVIEW_CONTENT_MAX_LENGTH = 50

type PostPreviewProps = {
  postData?: Partial<PostPreviewData> | null
  loading?: boolean
}

export default function PostPreview({
  postData,
  loading = false,
}: PostPreviewProps = {}) {
  // 加载时隐藏旧数据；草稿则按字段逐步显示，缺失部分保留骨架。
  const data = loading ? undefined : postData
  const { postId, isLiked, likeCount, userId, username } = data ?? {}
  const image = data?.image?.trim()
  const title = data?.title?.trim()
  const content = data?.content?.trim()
  const previewContent = Array.from(title || content || '')
    .slice(0, PREVIEW_CONTENT_MAX_LENGTH)
    .join('')
  const avatar = data?.avatar?.trim()
  const nickname = data?.nickname?.trim() || username?.trim()
  const canOpenPost = typeof postId === 'number' && postId > 0
  const hasLikeCount = typeof likeCount === 'number' && Number.isFinite(likeCount)
  const { openPostDetail, modal } = usePostDetail()

  const userInfo: Omit<UserResponse, 'email'> | null =
    typeof userId === 'number' && userId > 0 && nickname && avatar
      ? { id: userId, username: username ?? '', nickname, avatarUrl: avatar }
      : null

  return (
    <>
      {canOpenPost && modal}
      <div
        className={`w-full min-w-0 ${canOpenPost ? 'cursor-pointer' : ''}`}
        aria-busy={loading || !data || Object.keys(data).length === 0}
        onClick={canOpenPost ? openPostDetail : undefined}
      >
        <div className="aspect-[3/4] w-full overflow-hidden rounded-[18px]">
          {image ? (
            <Image
              key={image}
              src={image}
              alt={title || '帖子封面'}
              width="100%"
              height="100%"
              preview={false}
              fallback={POST_PLACEHOLDER}
              placeholder={<CoverSkeleton />}
              styles={{ image: { objectFit: 'cover' } }}
            />
          ) : (
            <CoverSkeleton />
          )}
        </div>

        <div className="mt-2 mb-2 px-3">
          {previewContent ? (
            <p className="m-0 line-clamp-2 whitespace-pre-wrap break-words">
              {previewContent}
            </p>
          ) : (
            <Skeleton
              active
              round
              title={false}
              paragraph={{ rows: 2, width: ['100%', '70%'] }}
              styles={{ paragraph: { margin: 0 } }}
            />
          )}
        </div>

        <div className="flex w-full items-center gap-2 px-3">
          {userInfo ? (
            <UserTag user={userInfo} className="min-w-0 flex-1" />
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              {avatar ? (
                <Image
                  src={avatar}
                  alt={`${nickname || '作者'}的头像`}
                  width={28}
                  height={28}
                  preview={false}
                  styles={{ image: { borderRadius: '50%', objectFit: 'cover' } }}
                />
              ) : (
                <Skeleton.Avatar active size={28} />
              )}
              {nickname ? (
                <span className="truncate">{nickname}</span>
              ) : (
                <Skeleton.Input
                  active
                  size="small"
                  style={{ width: 72, minWidth: 0, height: 16 }}
                />
              )}
            </div>
          )}

          {hasLikeCount ? (
            <PostLike
              // 帖子或服务端点赞数据变化时，重新初始化本地点赞状态。
              key={`${postId ?? 'draft'}:${isLiked}:${likeCount}`}
              isLiked={isLiked ?? false}
              likeCount={Math.max(0, likeCount)}
              disabled={!canOpenPost || typeof isLiked !== 'boolean'}
            />
          ) : (
            <Skeleton.Input
              active
              size="small"
              style={{ width: 40, minWidth: 0, height: 16 }}
            />
          )}
        </div>
      </div>
    </>
  )
}

function CoverSkeleton() {
  return (
    <Skeleton.Node
      active
      styles={{
        root: { display: 'block', width: '100%', height: '100%' },
        content: { width: '100%', height: '100%', borderRadius: 18 },
      }}
    />
  )
}

function PostLike({
  isLiked,
  likeCount,
  disabled,
}: {
  isLiked: boolean
  likeCount: number
  disabled: boolean
}) {
  const [isCurrentLike, setIsLike] = useState(isLiked)
  const displayLikeCount = Math.max(
    0,
    likeCount + Number(isCurrentLike) - Number(isLiked),
  )

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={isCurrentLike ? '取消点赞' : '点赞'}
      aria-pressed={isCurrentLike}
      className="flex min-h-0 shrink-0 items-center gap-1 rounded-none bg-transparent p-0 text-inherit enabled:cursor-pointer disabled:cursor-default disabled:opacity-100"
      onClick={(event) => {
        event.stopPropagation()
        setIsLike((prev) => !prev)
      }}
    >
      {isCurrentLike ? (
        <HeartFilled style={{ color: '#ff2442' }} />
      ) : (
        <HeartOutlined />
      )}
      <span>{displayLikeCount}</span>
    </button>
  )
}

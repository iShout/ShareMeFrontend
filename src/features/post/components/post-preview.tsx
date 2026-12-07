'use client'

import { useRef, useState } from 'react'
import { Image, Skeleton } from 'antd'
import TextPreview from '@/components/ui/text-preview'
import UserTag from '@/components/ui/user-tag'
import { HTTP_CONFIG } from '@/config/http'
import { useRequireAuth } from '@/features/auth/hooks/use-auth'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import type { UserResponse } from '@/types/user'
import type { PostPreviewData } from '@/types/post'
import { HeartOutlined, HeartFilled } from '@ant-design/icons'
import usePostDetail from '../hooks/use-post-detail'
import type { PostDetailCallbacks } from './post-detail-actions'
import { likePost, postLikeCancel } from '@/api/post'

export const POST_PLACEHOLDER = '/preview-placeholder.jpg'
const PREVIEW_CONTENT_MAX_LENGTH = 50

type PostPreviewProps = {
  postData?: Partial<PostPreviewData> | null
  loading?: boolean
  detailCallbacks?: PostDetailCallbacks
}

export default function PostPreview({
  postData,
  loading = false,
  detailCallbacks,
}: PostPreviewProps = {}) {
  const requireAuth = useRequireAuth()
  const [likeOverride, setLikeOverride] = useState<{
    sourceKey: string
    isLiked: boolean
    likeCount: number
  } | null>(null)
  const [likeUpdating, setLikeUpdating] = useState(false)
  const likeRequest = useRef({ pending: false, version: 0 })

  // 加载时隐藏旧数据；草稿则按字段逐步显示，缺失部分保留骨架。
  const data = loading ? undefined : postData
  const { postId, isLiked, likeCount, userId, username } = data ?? {}
  // 接口封面走同源代理；本地图片、上传预览地址保持原样。
  const cover = data?.image?.trim()
  const image = cover?.startsWith('/posts/')
    ? `${HTTP_CONFIG.baseURL}${cover}`
    : cover
  const title = data?.title?.trim()
  const content = data?.content?.trim()
  const previewContent = Array.from(title || content || '')
    .slice(0, PREVIEW_CONTENT_MAX_LENGTH)
    .join('')
  const avatar = data ? getAvatarImageUrl(data.avatar) : undefined
  const nickname = data?.nickname?.trim() || username?.trim()
  const canOpenPost = typeof postId === 'number' && postId > 0
  const likeSourceKey = `${postId ?? 'draft'}:${isLiked}:${likeCount}`
  const currentLike =
    likeOverride?.sourceKey === likeSourceKey ? likeOverride : null
  const currentlyLiked = currentLike?.isLiked ?? isLiked ?? false
  const currentLikeCount = currentLike?.likeCount ?? Math.max(0, likeCount ?? 0)
  const hasLikeCount =
    currentLike !== null ||
    (typeof likeCount === 'number' && Number.isFinite(likeCount))
  const likeDisabled =
    !canOpenPost ||
    likeUpdating ||
    (currentLike === null && typeof isLiked !== 'boolean')
  const like = {
    isLiked: currentlyLiked,
    likeCount: currentLikeCount,
    updating: likeUpdating,
    onToggle: toggleLike,
  }
  const { openPostDetail, modal } = usePostDetail(String(postId ?? ''), like, detailCallbacks)

  async function toggleLike() {
    if (!canOpenPost || likeRequest.current.pending || !requireAuth()) return

    likeRequest.current.pending = true
    likeRequest.current.version += 1
    setLikeUpdating(true)
    try {
      if (currentlyLiked) await postLikeCancel(postId)
      else await likePost(postId)

      setLikeOverride({
        sourceKey: likeSourceKey,
        isLiked: !currentlyLiked,
        likeCount: Math.max(0, currentLikeCount + (currentlyLiked ? -1 : 1)),
      })
    } catch {
      // httpRequest 已显示请求错误。
    } finally {
      likeRequest.current.pending = false
      setLikeUpdating(false)
    }
  }

  function handleOpenDetail() {
    const { pending, version } = likeRequest.current
    openPostDetail((post) => {
      // 忽略与点赞请求重叠的详情数据，避免覆盖刚更新的状态。
      if (pending || version !== likeRequest.current.version) return
      setLikeOverride({
        sourceKey: likeSourceKey,
        isLiked: post.isLiked,
        likeCount: post.likeCount,
      })
    })
  }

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
        onClick={canOpenPost ? handleOpenDetail : undefined}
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
          ) : title ? (
            <TextPreview title={title} />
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
                  styles={{
                    image: { borderRadius: '50%', objectFit: 'cover' },
                  }}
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
              isLiked={like.isLiked}
              likeCount={like.likeCount}
              disabled={likeDisabled}
              onToggle={like.onToggle}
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
  onToggle,
}: {
  isLiked: boolean
  likeCount: number
  disabled: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={isLiked ? '取消点赞' : '点赞'}
      aria-pressed={isLiked}
      className="flex min-h-0 shrink-0 items-center gap-1 rounded-none bg-transparent p-0 text-inherit enabled:cursor-pointer disabled:cursor-default disabled:opacity-100"
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      {isLiked ? (
        <HeartFilled style={{ color: '#ff2442' }} />
      ) : (
        <HeartOutlined />
      )}
      <span>{likeCount}</span>
    </button>
  )
}

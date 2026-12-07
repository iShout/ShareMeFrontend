'use client'
import { useState } from 'react'
import { Carousel, Image, Modal, Skeleton } from 'antd'
import {
  HeartOutlined,
  HeartFilled,
  StarOutlined,
  StarFilled,
} from '@ant-design/icons'
import Comments from '@/components/ui/comments'
import MarkdownContent from '@/components/ui/markdown-content'
import TextPreview from '@/components/ui/text-preview'
import UserTag from '@/components/ui/user-tag'
import { HTTP_CONFIG } from '@/config/http'
import { useRequireAuth } from '@/features/auth/hooks/use-auth'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import type { PostDetailResponse, PostImageResponse } from '@/types/post'
import { savePost, postSaveCancel } from '@/api/post'
import PostDetailActions, { type PostDetailCallbacks } from './post-detail-actions'

export type PostLikeControls = {
  isLiked: boolean
  likeCount: number
  updating: boolean
  onToggle: () => void
}

type PostDetailModalProps = {
  open: boolean
  onClose: () => void
  postData: PostDetailResponse | null
  images: PostImageResponse[]
  like: PostLikeControls
  callbacks?: PostDetailCallbacks
}

export default function PostDetailModal({
  open,
  onClose,
  postData,
  images,
  like,
  callbacks,
}: PostDetailModalProps) {
  const firstImage = images[0]
  const ratio = firstImage
    ? Math.min(firstImage.width / firstImage.height, 1.25)
    : 3 / 4
  const modalWidth = `calc(min(calc(90dvh * ${ratio}), calc(100vw - 432px)) + 400px)`

  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      closable={false}
      destroyOnHidden
      footer={null}
      width={modalWidth}
      className="max-w-[calc(100vw-32px)] pb-0 max-[680px]:w-[calc(100vw-24px)]! max-[680px]:max-w-[calc(100vw-24px)] focus-visible:outline-none"
      classNames={{
        container:
          'overflow-hidden rounded-[20px] p-0 text-foreground',
        body: 'p-0',
      }}
    >
      <div
        className="flex h-[90dvh] overflow-hidden max-[680px]:flex-col"
        aria-busy={!postData}
        onClick={(event) => event.stopPropagation()}
      >
        {postData ? (
          <PostDetailContent
            key={postData.postId}
            postData={postData}
            images={images}
            like={like}
            callbacks={callbacks}
            onClose={onClose}
          />
        ) : (
          <>
            <div className="h-full min-w-0 flex-1 p-4 max-[680px]:h-[44%] max-[680px]:flex-none">
              <Skeleton.Node
                active
                styles={{
                  root: { display: 'block', width: '100%', height: '100%' },
                  content: { width: '100%', height: '100%', borderRadius: 16 },
                }}
              />
            </div>
            <div className="w-100 shrink-0 border-l border-neutral-200 px-6 py-8 max-[680px]:w-full max-[680px]:flex-1 max-[680px]:border-t max-[680px]:border-l-0">
              <Skeleton active avatar paragraph={false} />
              <div className="mt-8">
                <Skeleton
                  active
                  title={{ width: '65%' }}
                  paragraph={{ rows: 5 }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

function PostDetailContent({
  postData,
  images,
  like,
  callbacks,
  onClose,
}: {
  postData: PostDetailResponse
  images: PostImageResponse[]
  like: PostLikeControls
  callbacks?: PostDetailCallbacks
  onClose: () => void
}) {
  const requireAuth = useRequireAuth()
  const {
    isSaved: isSavedOri,
    userId,
    username,
    nickname,
    avatar,
    title,
    content,
    createdAt,
    saveCount,
    postId,
  } = postData
  const userInfo = {
    id: userId,
    username,
    nickname: nickname?.trim() || username,
    avatarUrl: getAvatarImageUrl(avatar),
  }
  const post = {
    title,
    content,
    tags: [],
    date: createdAt,
    saves: saveCount,
  }

  const [activeImage, setActiveImage] = useState(0)
  const [isSave, setIsSave] = useState(isSavedOri)
  const displaySaveCount = post.saves + Number(isSave) - Number(isSavedOri)

  const hasMultipleImages = images.length > 1

  return (
    <>
      {/* 左侧多图：箭头、指示点、拖动和触摸滑动均可切换。 */}
      <div
        className="relative h-full min-w-0 flex-1 bg-surface max-[680px]:h-[44%] max-[680px]:flex-none"
        role="region"
        aria-label={images.length ? '帖子图片' : '帖子封面'}
        aria-roledescription={hasMultipleImages ? '轮播图' : undefined}
      >
        {images.length ? (
          <>
            <Carousel
              arrows={hasMultipleImages}
              dots={hasMultipleImages}
              draggable={hasMultipleImages}
              infinite={false}
              afterChange={setActiveImage}
              customPaging={(index) => (
                <button type="button" aria-label={`查看第 ${index + 1} 张图片`}>
                  {index + 1}
                </button>
              )}
              rootClassName={[
                'h-full [&_.slick-slider]:h-full [&_.slick-list]:h-full [&_.slick-track]:h-full [&_.slick-slide>div]:h-full',
                '[&_.slick-arrow]:size-9 [&_.slick-arrow]:min-h-0 [&_.slick-arrow]:rounded-full [&_.slick-arrow]:bg-black/40 [&_.slick-arrow]:opacity-100',
                '[&_.slick-arrow.slick-disabled]:hidden! [&_.slick-arrow:hover]:bg-black/60',
                '[&_.slick-arrow:focus-visible]:outline-2 [&_.slick-arrow:focus-visible]:outline-offset-2 [&_.slick-arrow:focus-visible]:outline-blue-600',
                '[&_.slick-arrow::after]:top-[13px] [&_.slick-arrow::after]:start-[13px] [&_.slick-arrow::after]:size-2.5 [&_.slick-prev]:start-3 [&_.slick-next]:end-3',
                '[&_.slick-dots_button]:min-h-0 [&_.slick-dots]:bottom-4 [&_.slick-dots]:mx-auto [&_.slick-dots]:w-fit [&_.slick-dots]:rounded-full [&_.slick-dots]:bg-black/40 [&_.slick-dots]:px-2 [&_.slick-dots]:py-2',
              ].join(' ')}
            >
              {images.map(({ imageId, imageUrl }, index) => (
                <div key={imageId} className="h-full">
                  <Image
                    src={`${HTTP_CONFIG.baseURL}${imageUrl}`}
                    alt={`${post.title}，第 ${index + 1} 张图片`}
                    width="100%"
                    height="100%"
                    preview={false}
                    draggable={false}
                    className="block object-contain"
                  />
                </div>
              ))}
            </Carousel>
            {hasMultipleImages && (
              <span
                className="pointer-events-none absolute top-4 right-4 rounded-full bg-black/50 px-3 py-1 text-xs text-white tabular-nums"
                aria-live="polite"
                aria-atomic="true"
              >
                {activeImage + 1} / {images.length}
              </span>
            )}
          </>
        ) : (
          <TextPreview title={post.title} />
        )}
      </div>

      {/* 右侧详情，桌面端固定 400px */}
      <div className="flex min-h-0 w-100 shrink-0 flex-col border-l border-neutral-200 max-[680px]:w-full max-[680px]:flex-1 max-[680px]:border-t max-[680px]:border-l-0">
        <div className="flex shrink-0 items-center gap-3 px-6 pt-6 pb-5 max-[680px]:px-5 max-[680px]:py-3">
          <UserTag user={userInfo} className="min-w-0 flex-1 [&_p]:truncate" />
          <div className="shrink-0">
            <PostDetailActions authorId={userId} postId={postId} callbacks={callbacks} onClose={onClose} />
          </div>
        </div>

        <Comments
          postId={postId}
          postAuthorId={userId}
          actions={
            <>
              <button
                type="button"
                disabled={like.updating}
                aria-label={like.isLiked ? '取消点赞' : '点赞'}
                aria-pressed={like.isLiked}
                className="flex min-h-0 shrink-0 items-center gap-1 rounded-none bg-transparent p-0 text-inherit"
                onClick={like.onToggle}
              >
                {like.isLiked ? (
                  <HeartFilled className="text-xl" style={{ color: '#ff2442' }} />
                ) : (
                  <HeartOutlined className="text-xl" />
                )}
                <span>{like.likeCount}</span>
              </button>
              <button
                type="button"
                aria-label={isSave ? '取消收藏' : '收藏'}
                aria-pressed={isSave}
                className="flex min-h-0 shrink-0 items-center gap-1 rounded-none bg-transparent p-0 text-inherit"
                onClick={async () => {
                  if (!requireAuth()) return
                  if (isSave) await postSaveCancel(postId)
                  else await savePost(postId)
                  setIsSave((prev) => !prev)
                }}
              >
                {isSave ? (
                  <StarFilled className="text-xl" style={{ color: '#FFC53D' }} />
                ) : (
                  <StarOutlined className="text-xl" />
                )}
                <span>{displaySaveCount}</span>
              </button>
            </>
          }
        >
          <div className="shrink-0 border-b border-neutral-200 pt-4 pb-6">
            <h2 className="m-0 mb-3 text-xl leading-relaxed font-semibold">
              {post.title}
            </h2>
            <div className="mb-3">
              <MarkdownContent text={post.content} preserveLineBreaks openLinksInNewTab />
            </div>
            <div className="mb-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
              {post.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
            <time dateTime={post.date} className="text-xs text-neutral-500">
              {post.date}
            </time>
          </div>

        </Comments>
      </div>
    </>
  )
}

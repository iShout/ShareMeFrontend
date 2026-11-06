'use client'
import { useState } from 'react'
import { Carousel, Image, Modal } from 'antd'
import {
  HeartOutlined,
  HeartFilled,
  StarOutlined,
  StarFilled,
  CommentOutlined,
} from '@ant-design/icons'

type PostDetailModalProps = {
  open: boolean
  onClose: () => void
}

const post = {
  nickname: 'houhhoo',
  avatarUrl: '/brand/default-avatar.jpg',
  imageUrls: ['/preview-placeholder.jpg', '/preview-placeholder2.jpg'],
  title: '把日常里可爱的一刻留下来',
  content: '今天也遇见了一点小美好。慢慢记录，慢慢分享。',
  tags: ['日常碎片', '生活记录', '分享美好'],
  date: '2026-11-05',
  likes: 30,
  saves: 5,
}

export default function PostDetailModal({
  open,
  onClose,
}: PostDetailModalProps) {
  const [imageRatio, setImageRatio] = useState(4495 / 6378)
  const [activeImage, setActiveImage] = useState(0)
  const [isLike, setIsLike] = useState(false)
  const [isSave, setIsSave] = useState(false)
  // 当前点赞 + 当前点赞状态 - 初始点赞状态
  const displayLikeCount = post.likes + Number(isLike) - Number(false)
  const displaySaveCount = post.saves + Number(isSave) - Number(false)

  const hasMultipleImages = post.imageUrls.length > 1

  // 以首图比例固定图片区域，切换不同比例的图片时弹窗不会跳动。
  const ratio = Math.min(imageRatio, 1.25)
  const modalWidth = `calc(min(calc(90dvh * ${ratio}), calc(100vw - 432px)) + 400px)`

  return (
    <Modal
      open={open}
      onCancel={onClose}
      centered
      footer={null}
      width={modalWidth}
      className="max-w-[calc(100vw-32px)] pb-0 max-[680px]:w-[calc(100vw-24px)]! max-[680px]:max-w-[calc(100vw-24px)] focus-visible:outline-none"
      classNames={{
        container:
          'overflow-hidden rounded-[20px] bg-white p-0 text-neutral-900',
        body: 'p-0',
        close: 'text-neutral-500 hover:text-neutral-900',
      }}
    >
      <div
        className="flex h-[90dvh] overflow-hidden max-[680px]:flex-col"
        onClick={(event) => event.stopPropagation()}
      >
        {/* 左侧多图：箭头、指示点、拖动和触摸滑动均可切换。 */}
        <div
          className="relative h-full min-w-0 flex-1 bg-white max-[680px]:h-[44%] max-[680px]:flex-none"
          role="region"
          aria-label="帖子图片"
          aria-roledescription="轮播图"
        >
          <Carousel
            arrows={hasMultipleImages}
            dots={hasMultipleImages}
            draggable={hasMultipleImages}
            infinite={false}
            afterChange={setActiveImage}
            prevArrow={<button type="button" aria-label="上一张图片" />}
            nextArrow={<button type="button" aria-label="下一张图片" />}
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
            {post.imageUrls.map((src, index) => (
              <div key={src} className="h-full">
                <Image
                  src={src}
                  alt={`${post.title}，第 ${index + 1} 张图片`}
                  width="100%"
                  height="100%"
                  preview={false}
                  draggable={false}
                  className="block object-contain"
                  onLoad={(event) => {
                    if (
                      index !== 0 ||
                      !(event.target instanceof HTMLImageElement)
                    )
                      return
                    const { naturalWidth, naturalHeight } = event.target
                    if (naturalWidth > 0 && naturalHeight > 0) {
                      setImageRatio(naturalWidth / naturalHeight)
                    }
                  }}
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
              {activeImage + 1} / {post.imageUrls.length}
            </span>
          )}
        </div>

        {/* 右侧详情，桌面端固定 400px */}
        <div className="flex min-h-0 w-100 shrink-0 flex-col border-l border-neutral-200 max-[680px]:w-full max-[680px]:flex-1 max-[680px]:border-t max-[680px]:border-l-0">
          <div className="flex shrink-0 items-center gap-3 pt-6 pr-14 pb-5 pl-6 max-[680px]:px-5 max-[680px]:py-3">
            <Image
              src={post.avatarUrl}
              alt={`${post.nickname}的头像`}
              width={40}
              height={40}
              preview={false}
              className="rounded-full object-cover"
            />
            <span>{post.nickname}</span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6">
            <div className="shrink-0 border-b border-neutral-200 pt-4 pb-6">
              <h2 className="m-0 mb-3 text-xl leading-relaxed font-semibold">
                {post.title}
              </h2>
              <p className="m-0 mb-3 text-sm leading-relaxed text-neutral-700">
                {post.content}
              </p>
              <div className="mb-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
                {post.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
              <time dateTime={post.date} className="text-xs text-neutral-500">
                {post.date}
              </time>
            </div>

            {/* 后续在这里放评论组件 */}
            <div className="flex min-h-37.5 flex-1 items-center justify-center text-sm text-neutral-400">
              评论区占位
            </div>
          </div>

          {/* 底部操作区，暂时只做展示 */}
          <div className="flex shrink-0 items-center gap-4 border-t border-neutral-200 px-5 py-4 text-sm">
            <div className="min-w-0 flex-1 rounded-full bg-neutral-100 px-3 py-2 text-neutral-500">
              说点什么…
            </div>
            <div
              className="flex items-center gap-1 cursor-pointer"
              onClick={() => setIsLike((prev) => !prev)}
            >
              {isLike ? (
                <HeartFilled className="text-xl" style={{ color: '#ff2442' }} />
              ) : (
                <HeartOutlined className="text-xl" />
              )}
              <span>{displayLikeCount}</span>
            </div>
            <div
              className="flex items-center gap-1 cursor-pointer"
              onClick={() => setIsSave((prev) => !prev)}
            >
              {isSave ? (
                <StarFilled className="text-xl" style={{ color: '#FFC53D' }} />
              ) : (
                <StarOutlined className="text-xl" />
              )}
              <span>{displaySaveCount}</span>
            </div>
            <div className="flex items-center gap-1">
              <CommentOutlined className="text-xl" />
              <span>0</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Button } from 'antd'
import { downloadPostImage, likePost, listPostImages, postLikeCancel } from '@/api/post'
import usePostDetail from '@/features/post/hooks/use-post-detail'
import { useObjectUrl } from '@/hooks/use-object-url'

const DEFAULT_COVER = '/illustrations/default-post-cover.png'

export function NotificationPostCover({ postId, onOpen }: { postId: number; onOpen: () => void }) {
  const [cover, setCover] = useState<{ postId: number; blob: Blob }>()
  const [like, setLike] = useState({ isLiked: false, likeCount: 0 })
  const [updating, setUpdating] = useState(false)
  const coverUrl = useObjectUrl(cover?.postId === postId ? cover.blob : null)
  const { openPostDetail, modal } = usePostDetail(String(postId), {
    ...like,
    updating,
    onToggle: toggleLike,
  })

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal, showErrorMessage: false }
    void listPostImages(postId, options)
      .then(async ([firstImage]) => {
        if (!firstImage) return
        const blob = await downloadPostImage(postId, firstImage.imageId, options)
        if (!controller.signal.aborted) setCover({ postId, blob })
      })
      .catch(() => {})
    return () => controller.abort()
  }, [postId])

  async function toggleLike() {
    setUpdating(true)
    try {
      await (like.isLiked ? postLikeCancel(postId) : likePost(postId))
      setLike({ isLiked: !like.isLiked, likeCount: like.likeCount + (like.isLiked ? -1 : 1) })
    } catch {
      // 请求层会显示失败提示。
    } finally {
      setUpdating(false)
    }
  }

  return (
    <>
      <Button
        type="text"
        className="relative size-12 shrink-0 overflow-hidden border border-divider p-0"
        aria-label="查看帖子"
        onClick={() => {
          onOpen()
          openPostDetail(({ isLiked, likeCount }) => setLike({ isLiked, likeCount }))
        }}
      >
        <Image
          src={coverUrl ?? DEFAULT_COVER}
          alt=""
          fill
          sizes="48px"
          unoptimized={Boolean(coverUrl)}
          className="object-cover"
          onError={() => setCover(undefined)}
        />
      </Button>
      {modal}
    </>
  )
}

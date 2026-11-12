import PostDetailModal from '../components/post-detail-modal'
import type { PostLikeControls } from '../components/post-detail-modal'
import { useRef, useState } from 'react'
import { getPostDetail, listPostImages } from '@/api/post'
import type { PostDetailResponse, PostImageResponse } from '@/types/post'

export default function usePostDetail(postId: string, like: PostLikeControls) {
  const [modalVisible, setVisible] = useState(false)
  const [detail, setDetail] = useState<{
    postData: PostDetailResponse
    images: PostImageResponse[]
  } | null>(null)
  const requestId = useRef(0)
  const openPostDetail = (onLoaded: (post: PostDetailResponse) => void) => {
    const id = ++requestId.current
    setDetail(null)
    setVisible(true)
    Promise.all([getPostDetail(postId), listPostImages(postId)])
      .then(([postData, images]) => {
        if (id !== requestId.current) return
        setDetail({ postData, images })
        onLoaded(postData)
      })
      .catch(() => {
        if (id === requestId.current) setVisible(false)
      })
  }

  const modal = (
    <PostDetailModal
      open={modalVisible}
      onClose={() => setVisible(false)}
      postData={detail?.postData ?? null}
      images={detail?.images ?? []}
      like={like}
    />
  )

  return {
    modal,
    openPostDetail,
  }
}

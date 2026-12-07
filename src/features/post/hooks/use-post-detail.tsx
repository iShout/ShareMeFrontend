import PostDetailModal from '../components/post-detail-modal'
import type { PostLikeControls } from '../components/post-detail-modal'
import type { PostDetailCallbacks } from '../components/post-detail-actions'
import { useRef, useState } from 'react'
import { getPostDetail, listPostImages, recordPostView } from '@/api/post'
import { getAccessToken } from '@/lib/auth/token'
import type { PostDetailResponse, PostImageResponse } from '@/types/post'

export default function usePostDetail(postId: string, like: PostLikeControls, callbacks?: PostDetailCallbacks) {
  const [modalVisible, setVisible] = useState(false)
  const [detail, setDetail] = useState<{
    postData: PostDetailResponse
    images: PostImageResponse[]
  } | null>(null)
  const requestId = useRef(0)
  const openPostDetail = (onLoaded: (post: PostDetailResponse) => void) => {
    const id = ++requestId.current
    const token = getAccessToken()
    setDetail(null)
    setVisible(true)
    Promise.all([getPostDetail(postId), listPostImages(postId)])
      .then(([postData, images]) => {
        if (id !== requestId.current) return
        setDetail({ postData, images })
        onLoaded(postData)
        if (postData && token && token === getAccessToken()) {
          void recordPostView(postId).catch(() => {})
        }
      })
      .catch(() => {
        if (id === requestId.current) setVisible(false)
      })
  }

  const modal = (
    <PostDetailModal
      open={modalVisible}
      onClose={() => {
        requestId.current += 1
        setVisible(false)
      }}
      postData={detail?.postData ?? null}
      images={detail?.images ?? []}
      like={like}
      callbacks={callbacks}
    />
  )

  return {
    modal,
    openPostDetail,
  }
}

import PostDetailModal from '../components/post-detail-modal'
import { useState } from 'react'

export default function usePostDetail() {
  const [modalVisible, setVisible] = useState(false)
  const openPostDetail = () => {
    setVisible(true)
  }

  const modal = (
    <PostDetailModal
      open={modalVisible}
      onClose={() => setVisible(false)}
    ></PostDetailModal>
  )
  return {
    modal,
    openPostDetail,
  }
}

import type { PostPreviewData } from '@/types/post'

type PostPreviewPatch = Partial<Pick<PostPreviewData, 'title' | 'content' | 'image'>>

// Next.js retains the source feed when navigating to the editor.
let editSource: { postId: string; update: (patch: PostPreviewPatch) => void } | undefined

export function rememberPostEditSource(postId: number, update: (patch: PostPreviewPatch) => void) {
  editSource = { postId: String(postId), update }
}

export function updateEditedPost(postId: string, patch: PostPreviewPatch) {
  if (editSource?.postId === postId) editSource.update(patch)
}

export function takePostEditSource(postId: string) {
  if (editSource?.postId !== postId) return false
  editSource = undefined
  return true
}

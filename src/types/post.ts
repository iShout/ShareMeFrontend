export interface CategoryResponse {
  id: number
  name: string
  slug: string
}

export interface PostImageResponse {
  imageId: number
  postId: number
  imageUrl: string
  width: number
  height: number
  sortOrder: number
}
export interface SyncPostImageItem {
  imageId?: number
  newFileIndex?: number
  sortOrder: number
}
export interface SyncPostImagesRequest {
  images: SyncPostImageItem[]
}
export type PostListSort = 'DEFAULT' | 'HOT'

export interface PostPreviewData {
  postId: number
  image?: string
  title?: string
  content: string
  userId: number
  username: string
  nickname: string
  avatar: string
  likeCount: number
  isLiked: boolean
}

// 创建post的响应
export interface CreatePostResponse {
  id: number
  categoryId: number
  title: string
}

// 创建post的请求体
export interface CreatePostRequest {
  categoryId: number
  title: string
  content: string
}

// post详情的响应
export type PostDetailResponse = {
  postId: number
  categoryId: number
  title: string
  content: string
  createdAt: string

  userId: number
  nickname: string
  username: string
  avatar: string | null

  isLiked: boolean
  likeCount: number
  isSaved: boolean
  saveCount: number
}

// post点赞或收藏的响应
export type postSaveOrLikeResponse = {
  postId: number
  userId: number
  createdAt: string
}


export type PostEvidence = {
  postId: string | number
  title: string
  content: string
  excerpt: string
}

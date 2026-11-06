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

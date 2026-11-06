import {
  httpDownload,
  httpRequest,
  httpUpload,
  type RequestOptions,
} from '@/lib/http'
import type {
  CategoryResponse,
  PostImageResponse,
  SyncPostImagesRequest,
  CreatePostResponse,
  CreatePostRequest
} from '@/types/post'

export const getCategories = (options?: RequestOptions) =>
  httpRequest<CategoryResponse[]>('/categories', undefined, options)

// 帖子 CRUD 接口实现后在此继续添加。
export const listPostImages = (postId: string | number) =>
  httpRequest<PostImageResponse[]>(`/posts/${postId}/images`)

export function uploadPostImage(
  postId: string | number,
  file: File,
  sortOrder: number,
  options?: RequestOptions,
) {
  const data = new FormData()
  data.append('file', file)
  data.append('sortOrder', String(sortOrder))
  return httpUpload<PostImageResponse>(`/posts/${postId}/images`, data, options)
}

// 上传图片列表
export function syncPostImages(
  postId: string | number,
  request: SyncPostImagesRequest,
  newFiles: File[] = [],
  options?: RequestOptions,
) {
  const data = new FormData()
  // Java 的 @RequestPart("request") 需要 application/json 类型的 part。
  data.append(
    'request',
    new Blob([JSON.stringify(request)], { type: 'application/json' }),
  )
  newFiles.forEach((file) => data.append('newFiles', file))
  return httpUpload<PostImageResponse[]>(`/posts/${postId}/images`, data, {
    ...options,
    method: 'PUT',
  })
}

export const downloadPostImage = (
  postId: string | number,
  imageId: string | number,
  options?: RequestOptions,
) => httpDownload(`/posts/${postId}/images/${imageId}`, undefined, options)


// 创建新帖子
export const createNewPost = (data: CreatePostRequest) =>
  httpRequest<CreatePostResponse>('/posts/new', data, {
    method: 'POST',
  })


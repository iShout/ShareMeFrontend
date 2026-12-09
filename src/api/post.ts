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
  CreatePostRequest,
  PostListSort,
  PostPreviewData,
  PostDetailResponse,
  postSaveOrLikeResponse,
  PostEvidence,
} from '@/types/post'

import type { PageRequest, PageResponse } from '@/types/common'

export const getCategories = (options?: RequestOptions) =>
  httpRequest<CategoryResponse[]>('/categories', undefined, options)

export const listPostImages = (postId: string | number, options?: RequestOptions) =>
  httpRequest<PostImageResponse[]>(`/posts/${postId}/images`, undefined, options)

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

export const updatePost = (postId: string | number, data: CreatePostRequest) =>
  httpRequest<CreatePostResponse>(`/posts/${postId}/update`, data, { method: 'PUT' })

export const deletePost = (postId: string | number) =>
  httpRequest<number>(`/posts/${postId}/delete`, undefined, { method: 'DELETE' })

// 分页查询帖子
export const getPostsList = (
  data: PageRequest & { userId?: number; sort?: PostListSort },
  options?: RequestOptions,
) => {
  return httpRequest<PageResponse<PostPreviewData>>('/posts/list', data, {
    ...options,
    method: 'POST',
  })
}

export const getMyPostsList = (
  source: 'SAVES' | 'LIKES' | 'HISTORY',
  data: PageRequest,
  options?: RequestOptions,
) =>
  httpRequest<PageResponse<PostPreviewData>>(`/posts/me/${source}`, data, {
    ...options,
    method: 'POST',
  })

// 查询帖子详情
export const getPostDetail = (postId: string | number, options?: RequestOptions) => {
  return httpRequest<PostDetailResponse>(`/posts/${postId}/detail`, undefined, options)
}

export const recordPostView = (postId: string | number) =>
  httpRequest<void>(`/posts/${postId}/view`, undefined, {
    method: 'POST',
    showErrorMessage: false,
  })

//点赞帖子
export const likePost = (postId: string | number) => {
  return httpRequest<postSaveOrLikeResponse>(`/posts/${postId}/like`)
}

//收藏帖子
export const savePost = (postId: string | number) => {
  return httpRequest<postSaveOrLikeResponse>(`/posts/${postId}/save`)
}

//取消点赞
export const postLikeCancel = (postId: string | number) => {
  return httpRequest<void>(`/posts/${postId}/like/cancel`)
}

//取消收藏
export const postSaveCancel = (postId: string | number) => {
  return httpRequest<void>(`/posts/${postId}/save/cancel`)
}

// // rag查询post
// export const searchPostRag = (query: string, options?: RequestOptions) => {
//   return httpRequest<Array<PostEvidence>>('/posts/search/semantic', query, {
//     ...options,
//     method: 'POST',
//   })
// }

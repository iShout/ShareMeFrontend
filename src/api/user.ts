import {
  httpDownload,
  httpRequest,
  httpUpload,
  type RequestOptions,
} from '@/lib/http'
import type {
  UploadAvatarResponse,
  UserCreateRequest,
  UserResponse,
  MeDetailResponse,
  UserDetailResponse,
  FollowActionResponse,
} from '@/types/user'

export const createUser = (data: UserCreateRequest) =>
  httpRequest<UserResponse>('/user/create', data, {
    method: 'POST',
    headers: { Authorization: false },
  })

export function uploadAvatar(file: File, options?: RequestOptions) {
  const data = new FormData()
  data.append('file', file)
  return httpUpload<UploadAvatarResponse>('/user/uploadAvatar', data, options)
}

// 头像读取也需要 Bearer token，取 Blob 后用 URL.createObjectURL 展示。
export const downloadAvatar = (
  userId: string | number,
  options?: RequestOptions,
) => httpDownload(`/user/${userId}/avatar`, undefined, options)

// 获取当前用户的详情
export function getMeDetail() {
  return httpRequest<MeDetailResponse>('/user/meDetail')
}

// 获取给定的用户详情
export function getUserDetail(userId: number | string) {
  return httpRequest<UserDetailResponse>(`/user/${userId}/detail`)
}

// 关注用户
export function followUser(userId: number | string) {
  return httpRequest<FollowActionResponse>(
    `/user/${userId}/follow`,
    undefined,
    { method: 'PUT' },
  )
}

// 取关用户
export function unfollowUser(userId: number | string) {
  return httpRequest<FollowActionResponse>(
    `/user/${userId}/unfollow`,
    undefined,
    { method: 'DELETE' },
  )
}

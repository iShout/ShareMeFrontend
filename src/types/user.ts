export interface UserCreateRequest {
  username: string
  password: string
  email?: string
  nickname?: string
}
export interface UserResponse {
  id: number
  username: string
  email: string | null
  nickname: string | null
  avatarUrl: string | null
}
export interface UploadAvatarResponse {
  userid: number
  imageUrl: string
}

// 个人中心数据响应
export interface MeDetailResponse {
  username: string
  email: string
  nickname: string
  bio: string
  saves: number
  likes: number
  followers: number
  followings: number
}

// 用户查询数据响应
export interface UserDetailResponse {
  username: string
  nickname: string | null
  bio: string | null
  followers: number
  followings: number
  isFollowing: boolean | null
}

// 关注/取关数据响应
export type FollowActionResponse = {
  followingId: number
  followerId: number
  action: string
}

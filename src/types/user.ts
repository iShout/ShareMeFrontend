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

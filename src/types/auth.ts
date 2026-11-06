export interface LoginRequest {
  username: string
  password: string
}
export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiredIn: number
}
export interface CurrentUser {
  id: number
  username: string
  email: string | null
  nickname: string | null
}

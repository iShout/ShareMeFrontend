import { downloadAvatar } from '@/api/user'
import { HTTP_CONFIG } from '@/config/http'
import { HttpError } from '@/lib/http'

export const DEFAULT_AVATAR_URL = '/brand/default-avatar.jpg'
const MAX_AVATAR_EDGE = 512

export function getAvatarImageUrl(avatar: string | null | undefined) {
  const url = avatar?.trim()
  return url?.startsWith('/user/')
    ? `${HTTP_CONFIG.baseURL}${url}`
    : url || DEFAULT_AVATAR_URL
}

/** 没有自定义头像时返回 null，由 Provider 使用默认头像地址。 */
export async function loadAvatarBlob(
  userId: string | number,
  signal?: AbortSignal,
): Promise<Blob | null> {
  try {
    const blob = await downloadAvatar(userId, {
      signal,
      // 头像地址固定，恢复会话时让浏览器校验缓存中的版本。
      headers: { 'Cache-Control': 'no-cache' },
      showErrorMessage: (error) => error.status !== 404,
    })
    return blob.size > 0 ? blob : null
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  }
}

export async function prepareAvatarImage(
  image: HTMLImageElement,
  crop: { x: number; y: number; size: number },
  file: File,
) {
  const edge = Math.max(1, Math.floor(Math.min(crop.size, MAX_AVATAR_EDGE)))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = edge
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法处理头像图片')

  try {
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, edge, edge)

    // JPEG 用有损编码减小体积，其他格式转为 PNG 保留透明背景。
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result)
        else reject(new Error('无法生成头像图片'))
      }, type, 0.88)
    })
    const extension = blob.type === 'image/jpeg' ? 'jpg' : 'png'
    return new File([blob], `avatar.${extension}`, { type: blob.type })
  } finally {
    canvas.width = canvas.height = 0
  }
}

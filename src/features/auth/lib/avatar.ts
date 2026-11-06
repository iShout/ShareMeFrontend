import { downloadAvatar } from '@/api/user'
import { HttpError } from '@/lib/http'

export const DEFAULT_AVATAR_URL = '/brand/default-avatar.jpg'

/** 没有自定义头像时返回 null，由 Provider 使用默认头像地址。 */
export async function loadAvatarBlob(
  userId: string | number,
  signal?: AbortSignal,
): Promise<Blob | null> {
  try {
    const blob = await downloadAvatar(userId, {
      signal,
      showErrorMessage: (error) => error.status !== 404,
    })
    return blob.size > 0 ? blob : null
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  }
}

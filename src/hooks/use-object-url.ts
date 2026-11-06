import { useEffect, useState } from 'react'

export function useObjectUrl(blob: Blob | null | undefined) {
  const [resource, setResource] = useState<{ blob: Blob; url: string }>()

  useEffect(() => {
    if (!blob || blob.size === 0) {
      // 清除状态中的 Blob 引用，避免退出登录后仍保留旧图片数据。
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResource(undefined)
      return
    }

    const objectUrl = URL.createObjectURL(blob)
    // 将浏览器创建的资源句柄同步给界面，其生命周期由此 Effect 管理。
    setResource({ blob, url: objectUrl })

    return () => URL.revokeObjectURL(objectUrl)
  }, [blob])

  // Blob 更换后，在新 Effect 执行前不再向界面提供旧头像。
  return blob && blob.size > 0 && resource?.blob === blob
    ? resource.url
    : undefined
}

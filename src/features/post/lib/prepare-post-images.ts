const MB = 1024 * 1024

export const POST_IMAGE_LIMITS = {
  maxInputBytes: 20 * MB,
  maxOutputBytes: 2 * MB,
  targetBytes: MB,
  maxDimension: 2560,
  minResizeDimension: 2048,
  maxPixels: 64_000_000,
} as const

export const POST_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'

export function validatePostImageSource(file: File) {
  if (!file.size) throw new Error('图片不能为空')
  if (file.size > POST_IMAGE_LIMITS.maxInputBytes) {
    throw new Error('原图不能超过 20MB，请先导出较小的图片')
  }
  if (file.type && !POST_IMAGE_ACCEPT.split(',').includes(file.type)) {
    throw new Error('请选择 JPG、PNG 或 WebP 图片；HEIC、GIF 请先转换格式')
  }
}

async function readImageType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte)) {
    return 'image/png'
  }
  if (
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp'
  }
  throw new Error('图片内容无效，请选择有效的 JPG、PNG 或 WebP 文件')
}

async function decodeImage(file: File) {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return {
      source: bitmap as CanvasImageSource,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return {
      source: image as CanvasImageSource,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob && blob.type === type) resolve(blob)
      else reject(new Error('浏览器无法生成图片，请更换图片或浏览器后重试'))
    }, type, quality)
  })
}

async function encodePhoto(canvas: HTMLCanvasElement) {
  // 1MB 是优化目标；达到画质下限后允许保留至 2MB，不强行压低画质。
  let result = await toBlob(canvas, 'image/jpeg', 0.9)
  for (const quality of [0.86, 0.82]) {
    if (result.size <= POST_IMAGE_LIMITS.targetBytes) break
    const candidate = await toBlob(canvas, 'image/jpeg', quality)
    if (candidate.size < result.size) result = candidate
  }
  return result
}

function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number) {
  const { data } = context.getImageData(0, 0, width, height)
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true
  }
  return false
}

export async function preparePostImage(file: File): Promise<File> {
  validatePostImageSource(file)
  const type = await readImageType(file)
  const image = await decodeImage(file).catch(() => {
    throw new Error('无法解码图片，文件可能损坏或当前浏览器不支持该格式')
  })
  const canvas = document.createElement('canvas')
  try {
    if (!image.width || !image.height || image.width * image.height > POST_IMAGE_LIMITS.maxPixels) {
      throw new Error('原图不能超过 6400 万像素，请先导出较小的图片')
    }
    const originalLongEdge = Math.max(image.width, image.height)
    const withinDimensions = originalLongEdge <= POST_IMAGE_LIMITS.maxDimension
    // 合规的小照片、PNG 原样保留，避免重复有损编码或损伤文字。
    if (withinDimensions && (
      (type === 'image/jpeg' && file.size <= POST_IMAGE_LIMITS.targetBytes) ||
      (type === 'image/png' && file.size <= POST_IMAGE_LIMITS.maxOutputBytes)
    )) return file

    let longEdge = Math.min(originalLongEdge, POST_IMAGE_LIMITS.maxDimension)
    const minLongEdge = Math.min(originalLongEdge, POST_IMAGE_LIMITS.minResizeDimension)
    let outputType: 'image/png' | 'image/jpeg' | undefined
    while (true) {
      const scale = longEdge / originalLongEdge
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('当前浏览器无法处理图片，请更换浏览器后重试')
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      context.drawImage(image.source, 0, 0, canvas.width, canvas.height)

      outputType ??= type === 'image/png' || (
        type === 'image/webp' && hasTransparency(context, canvas.width, canvas.height)
      ) ? 'image/png' : 'image/jpeg'
      let blob = outputType === 'image/png'
        ? await toBlob(canvas, 'image/png')
        : await encodePhoto(canvas)
      // 超大的不透明 PNG 照片可以转 JPEG；透明图片仍保留 PNG。
      if (blob.size > POST_IMAGE_LIMITS.maxOutputBytes && outputType === 'image/png' &&
        !hasTransparency(context, canvas.width, canvas.height)) {
        outputType = 'image/jpeg'
        blob = await encodePhoto(canvas)
      }
      if (blob.size <= POST_IMAGE_LIMITS.maxOutputBytes) {
        if (withinDimensions && type !== 'image/webp' && file.size <= blob.size) return file
        const extension = blob.type === 'image/png' ? 'png' : 'jpg'
        return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${extension}`, {
          type: blob.type,
          lastModified: file.lastModified,
        })
      }
      if (longEdge <= minLongEdge) {
        throw new Error('图片优化后仍超过 2MB，为保留清晰度已停止压缩，请手动缩小后重试')
      }
      longEdge = Math.max(minLongEdge, Math.floor(longEdge * 0.85))
    }
  } finally {
    image.close()
    canvas.width = canvas.height = 0
  }
}

export async function preparePostImages(files: File[]): Promise<File[]> {
  // 串行处理，避免多张手机原图同时解码占用过多内存。
  const result: File[] = []
  for (const file of files) {
    try {
      result.push(await preparePostImage(file))
    } catch (error) {
      throw new Error(`${file.name}：${error instanceof Error ? error.message : '图片处理失败'}`)
    }
  }
  return result
}

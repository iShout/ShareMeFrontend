import { postGenerateHelper } from '@/agent/featrues/postGenerateHelper'
import { z } from 'zod'

const postImage = z
  .file()
  .min(1)
  .max(2 * 1024 * 1024)
  .mime(['image/jpeg', 'image/png', 'image/webp'])

const postGenerateRequest = z.object({
  prompt: z.string().trim().min(1),
  images: z.array(postImage).max(9).default([]),
})

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''

  const body = contentType.startsWith('multipart/form-data')
    ? await request
        .formData()
        .then((form) => ({
          prompt: form.get('prompt'),
          images: form.getAll('images'),
        }))
        .catch(() => null)
    : await request.json().catch(() => null)
    
  const parsed = postGenerateRequest.safeParse(body)

  if (!parsed.success) {
    return Response.json({ error: '没有输入prompt' }, { status: 400 })
  }
  const { prompt, images } = parsed.data
  const { title, content } = await postGenerateHelper({ prompt, images })
  return Response.json({ title, content })
}

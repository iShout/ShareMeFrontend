import { translate } from '@/agent/featrues/translate'
import { z } from 'zod'

const translateRequest = z.object({
  text: z.string().trim().min(1),
})

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = translateRequest.safeParse(body)

  if (!parsed.success) {
    return Response.json({ error: '请输入要翻译的文本' }, { status: 400 })
  }

  try {
    const { translation } = await translate(parsed.data.text)
    return Response.json({ translation })
  } catch (error) {
    console.error('翻译失败', error)
    return Response.json({ error: '翻译失败，请重试' }, { status: 500 })
  }
}

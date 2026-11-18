import { SystemMessage, HumanMessage } from '@langchain/core/messages'
import { postOutputSchema } from './schemas'
import { createModel } from '@/agent/model'

export async function postGenerateHelper({
  prompt,
  images = [],
}: {
  prompt: string
  images?: File[]
}) {
  const model = createModel().withStructuredOutput(postOutputSchema, {
    method: 'jsonMode',
  })

  const imageBlocks = await Promise.all(
    images.map(async (file) => {
      const base64 = Buffer.from(await file.arrayBuffer()).toString('base64')

      return {
        type: 'image_url' as const,
        image_url: { url: `data:${file.type};base64,${base64}` },
      }
    }),
  )

  return model.invoke([
    new SystemMessage(
      '根据用户的写作要求和参考图片生成帖子。标题最多 30 字，正文最多 500 字。用户未指定长度时，正文写 300–500 字。请只输出包含 title 和 content 的 JSON。',
    ),
    new HumanMessage({
      content: [{ type: 'text', text: prompt }, ...imageBlocks],
    }),
  ])
}

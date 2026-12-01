import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { serverRequest } from '@/lib/http/server'

const searchResponseSchema = z.object({
  sources: z.array(
    z.object({
      postId: z.string().regex(/^[1-9]\d*$/),
      title: z.string(),
      content: z.string(),
      excerpt: z.string(),
    }),
  ),
})

export const postSearch = tool(
  async ({ query }, config) => {
    const response = await serverRequest(
      '/posts/search/semantic',
      { query },
      {
        method: 'POST',
        timeout: 60_000,
        signal: config?.signal,
      },
    )

    const result = searchResponseSchema.parse(response)
    return JSON.stringify({
      sources: result.sources.map((source) => ({
        ...source,
        href: `/post/${source.postId}`,
      })),
    })
  },
  {
    name: 'search_posts',

    description:
      '搜索 ShareMe 站内帖子，获取相关原文片段和原帖链接。' +
      '回答需要站内经验或帖子依据的问题时使用。',

    schema: z.object({
      query: z
        .string()
        .trim()
        .min(1)
        .describe('包含主题、条件的完整检索问题'),
    }),
  },
)

import { z } from 'zod'

export const titleOutputSchema = z.object({
  title: z
    .string()
    .min(1)
    .max(30)
    .describe('根据提供的内容生成一个简短的title，1到30个字符'),
})

export const translateOutputSchema = z.object({
  translation: z
    .string()
    .describe(
      '输入内容翻译的结果。如果输入文本是非中文，则翻译为中文。如果输入文本是中文，则翻译为English',
    ),
})

export const postOutputSchema = z.object({
  title: z.string().min(1).max(30).describe('生成的帖子的标题'),
  content: z.string().min(1).max(500).describe('生成帖子的详细内容'),
})

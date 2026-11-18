import { z } from 'zod'

export const titleOutputSchema = z.object({
  title: z
    .string()
    .min(1)
    .max(30)
    .describe('根据提供的内容生成一个简短的title，1到30个字符'),
})

import { ChatDeepSeek } from '@langchain/deepseek'

export const createModel = () => {
  const apiKey = process.env.DEEPSEEK_API_KEY

  if (!apiKey) {
    throw new Error('未配置 DEEPSEEK_API_KEY。')
  }

  return new ChatDeepSeek({
    apiKey,
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    configuration: {
      baseURL: 'https://api.deepseek.com',
    },
    modelKwargs: {
      thinking: {
        type: 'disabled',
      },
    },
    maxRetries: 0,
    timeout: 30000,
  })
}

import { titleOutputSchema } from './schemas'
import { createModel } from '@/agent/model'
import { SystemMessage, HumanMessage } from '@langchain/core/messages'

export const generateTitle = (firstMessage: string) => {
  const model = createModel().withStructuredOutput(titleOutputSchema, {
    method: 'jsonMode',
  })

  return model.invoke([
    new SystemMessage(
      '根据后面给出的信息生成简短标题，返回 JSON，例如 {"title":"旅行计划"}。标题最多 30 个字符。',
    ),
    new HumanMessage(firstMessage),
  ])
}

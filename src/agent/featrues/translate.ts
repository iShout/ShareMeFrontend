import { SystemMessage, HumanMessage } from '@langchain/core/messages'
import { translateOutputSchema } from './schemas'
import { createModel } from '@/agent/model'

export function translate(text: string) {
  const model = createModel().withStructuredOutput(translateOutputSchema, {
    method: 'jsonMode',
  })
  return model.invoke([
    new SystemMessage(
      [
        '你需要将用户输入的Text翻译成需要的语言。如果Text是非中文语言，就翻译成中文。 如果Text是中文语言，就翻译成English',
        "请只返回 JSON，例如 {'translation':'你好'}。",
      ].join(','),
    ),
    new HumanMessage(text),
  ])
}

import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from '@langchain/core/messages'
import {
  Annotation,
  END,
  MessagesAnnotation,
  START,
  StateGraph,
} from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { createModel } from './model'
import type { ClientTool } from '@langchain/core/tools'
import type { RunnableConfig } from '@langchain/core/runnables'
import systemPrompt from './systemPrompt'
import { agentCheckpointer } from './memory'
import { generateTitle } from './featrues/generateTitle'

import { postSearch } from './tools'

const AgentState = Annotation.Root({
  ...MessagesAnnotation.spec,
  title: Annotation<string>(),
})

export const createAgent = () => {
  const tools: ClientTool[] = [postSearch]
  const modelWithTools = createModel().bindTools(tools)

  const toolNode = new ToolNode(tools)
  const callModel = async (
    state: typeof AgentState.State,
    config: RunnableConfig,
  ) => {
    // 图使用 messages 模式时会转发模型片段，节点仍需把完整回复写回状态。
    const response = await modelWithTools.invoke(
      [new SystemMessage(systemPrompt), ...state.messages],
      config,
    )

    return { messages: [response] }
  }

  return (
    new StateGraph(AgentState)
      .addNode('model', callModel)
      .addNode('tools', toolNode)
      .addNode('generateTitle', async (state, config) => {
        const firstMessage = state.messages.find(HumanMessage.isInstance)?.text
        if (!firstMessage) return {}

        try {
          const result = await generateTitle(firstMessage)
          const title = result.title.trim()
          return title ? { title } : {}
        } catch (error) {
          config?.signal?.throwIfAborted()
          console.warn('生成会话标题失败', error)
          return {}
        }
      })
      .addEdge(START, 'model')
      .addConditionalEdges(
        'model',
        (state, config) => {
          const lastMessage = state.messages.at(-1)

          if (
            lastMessage &&
            AIMessage.isInstance(lastMessage) &&
            lastMessage.tool_calls?.length
          ) {
            return 'tools'
          }

          return config?.configurable?.needGenerateTitle === true
            ? 'generateTitle'
            : END
        },
        ['tools', 'generateTitle', END],
      )
      // 工具结果必须交给model解析
      .addEdge('tools', 'model')
      .addEdge('generateTitle', END)
      .compile({
        checkpointer: agentCheckpointer,
      })
  )
}

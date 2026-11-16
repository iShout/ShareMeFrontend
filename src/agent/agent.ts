import { AIMessage, SystemMessage } from '@langchain/core/messages'
import {
  END,
  MessagesAnnotation,
  START,
  StateGraph,
} from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { createModel } from './model'
import type { ClientTool } from '@langchain/core/tools'
import systemPrompt from './systemPrompt'
import { agentCheckpointer } from './memory'

export const createAgent = () => {
  const tools: ClientTool[] = []
  const modelWithTools = createModel().bindTools(tools)

  const toolNode = new ToolNode(tools)
  const callModel = async (state: typeof MessagesAnnotation.State) => {
    // 图使用 messages 模式时会转发模型片段，节点仍需把完整回复写回状态。
    const response = await modelWithTools.invoke([
      new SystemMessage(systemPrompt),
      ...state.messages,
    ])

    return { messages: [response] }
  }

  // model调用后，走向哪个节点？
  const routeAfterModel = (
    state: typeof MessagesAnnotation.State,
  ): 'tools' | typeof END => {
    const lastMessage = state.messages.at(-1)

    if (
      lastMessage &&
      AIMessage.isInstance(lastMessage) &&
      lastMessage.tool_calls?.length! > 0
    )
      return 'tools'

    return END
  }

  return (
    new StateGraph(MessagesAnnotation)
      .addNode('model', callModel)
      .addNode('tools', toolNode)
      .addEdge(START, 'model')
      .addConditionalEdges('model', routeAfterModel, ['tools', END])
      // 工具结果必须交给model解析
      .addEdge('tools', 'model')
      .compile({
        checkpointer: agentCheckpointer,
      })
  )
}

import {
  HumanMessage,
  ToolMessage,
  AIMessage,
  BaseMessage,
} from '@langchain/core/messages'
import { agentCheckpointer } from './memory'
import type { Message } from '@/types/aiChat'

type AgentTraceEntry =
  | {
      type: 'tool_call'
      id?: string
      name: string
      args: Record<string, unknown>
    }
  | {
      type: 'tool_result'
      toolCallId: string
      content: ToolMessage['content']
    }

export async function runAgent(
  query: string,
  threadId: string,
  { onDelta, signal }: { onDelta?: (text: string) => void; signal?: AbortSignal } = {},
) {
  const normalizedQuery = query.trim()
  const normalizedThreadId = threadId.trim()

  if (!normalizedQuery) {
    throw new Error('请输入需要查询的问题。')
  }

  if (!normalizedThreadId) {
    throw new Error('当前对话缺少会话标识。')
  }

  // 真正提问时才加载模型和知识工具，历史读取与清空只依赖 Checkpointer。
  const { createAgent } = await import('./agent')
  const agent = createAgent()

  const config = {
    configurable: { thread_id: normalizedThreadId },
    recursionLimit: 8,
  }
  const previousMessages = (await agent.getState(config)).values.messages ?? []

  const messages = await agent.stream(
    { messages: [new HumanMessage(normalizedQuery)] },
    { ...config, streamMode: 'messages', signal },
  )

  for await (const [message, metadata] of messages) {
    signal?.throwIfAborted()
    // 界面只接收模型节点生成的 AI 正文片段。
    if (metadata.langgraph_node !== 'model' || !AIMessage.isInstance(message)) continue

    const text = message.text
    if (text) onDelta?.(text)
  }

  signal?.throwIfAborted()
  const resultMessages = (await agent.getState(config)).values.messages ?? []
  const currentMessages = resultMessages.slice(previousMessages.length)
  const trace: AgentTraceEntry[] = []

  for (const message of currentMessages) {
    if (AIMessage.isInstance(message)) {
      for (const call of message.tool_calls ?? []) {
        trace.push({
          type: 'tool_call',
          id: call.id,
          name: call.name,
          args: call.args,
        })
      }
    } else if (ToolMessage.isInstance(message)) {
      trace.push({
        type: 'tool_result',
        toolCallId: message.tool_call_id,
        content: message.content,
      })
    }
  }

  return { answer: resultMessages.at(-1)?.text, trace }
}

export async function getHistoryById(
  threadId: string,
): Promise<Message[]> {
  const checkpoint = await agentCheckpointer.getTuple({
    configurable: {
      thread_id: threadId,
    },
  })
  const rawMessages: unknown = checkpoint?.checkpoint.channel_values.messages
  const messages: BaseMessage[] = Array.isArray(rawMessages)
    ? rawMessages.filter((message: unknown) => BaseMessage.isInstance(message))
    : []

  // 页面历史只暴露用户消息和最终回答，不显示工具原始结果。
  return messages.flatMap<Message>((message) => {
    if (HumanMessage.isInstance(message)) {
      return [{ role: 'user', content: message.text }]
    }

    if (
      AIMessage.isInstance(message) &&
      !message.tool_calls?.length &&
      message.text
    ) {
      return [{ role: 'assistant', content: message.text }]
    }

    return []
  })
}

function clearHistory(threadId: string) {
  agentCheckpointer.deleteThread(threadId)
}

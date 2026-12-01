import { getAccessToken, invalidateSession } from '@/lib/auth/token'
import type { AgentStreamEvent, Message } from '@/types/aiChat'

function requireAccessToken() {
  const token = getAccessToken()
  if (token) return token

  invalidateSession(null)
  throw new Error('请先登录')
}

export async function fetchConversationHistory(
  conversationId: string,
  signal: AbortSignal,
): Promise<Message[]> {
  const token = requireAccessToken()

  const response = await fetch(`/ai-chat/${encodeURIComponent(conversationId)}/messages`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  })
  if (response.status === 401) invalidateSession(token)
  if (!response.ok) throw new Error(`读取对话历史失败（${response.status}）`)

  return response.json()
}

export async function streamAgent(
  conversationId: string,
  query: string,
  onDelta: (text: string) => void,
  signal: AbortSignal,
  onTitle?: (title: string) => void,
) {
  const token = requireAccessToken()

  const response = await fetch(`/ai-chat/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
    signal,
  })

  if (response.status === 401) invalidateSession(token)
  if (!response.ok || !response.body) {
    throw new Error(`AI 对话请求失败（${response.status}）`)
  }

  // 流式解码会保留跨网络块的 UTF-8 字节，中文被分块时也能还原。
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      // 网络分块可能截断一行，也可能一次包含多行。
      const lines = (buffer + value).split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        const event: AgentStreamEvent = JSON.parse(line)

        if (event.type === 'done') return event.sources ?? []
        if (event.type === 'error') throw new Error('AI 回复生成失败')
        if (event.type === 'delta') onDelta(event.text)
        if (event.type === 'title') onTitle?.(event.title)
      }
    }

    // 收到 done 事件才算生成完成，直接读到流末尾视为中断。
    throw new Error('AI 回复流提前结束')
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

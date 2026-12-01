export type PostSource = {
  postId: string
  title: string
  excerpt: string
}

export type Message = {
  role: 'assistant' | 'user'
  content: string
  sources?: PostSource[]
}

export type AgentStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'title'; title: string }
  | { type: 'done'; sources?: PostSource[] }
  | { type: 'error' }

export type AiConversationListItem = {
  id: string
  title: string
}

// 新创建 / 修改chat 的参数
export type NewChatOrUpdateRequest = {
  id: string
  title: string
}

// 创建chat的响应
export type NewChatResponse = {
  id: string
  userid: number
  title: string
  createdAt: string
}

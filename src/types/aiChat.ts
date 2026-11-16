export type Message = {
  role: 'assistant' | 'user'
  content: string
}

export type AgentStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error' }

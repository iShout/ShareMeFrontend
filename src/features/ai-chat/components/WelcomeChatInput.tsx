'use client'

import { useRouter } from 'next/navigation'
import { saveFirstMessage } from '../lib/first-message'
import { ChatInput } from './ChatInput'

export function WelcomeChatInput() {
  const router = useRouter()

  function handleSend(content: string) {
    const conversationId = crypto.randomUUID()
    // 先按会话 ID 暂存正文，详情页跳转后就能取到。
    saveFirstMessage(conversationId, content)
    router.push(`/ai-chat/${conversationId}`)
  }

  return <ChatInput variant="welcome" onSend={handleSend} />
}

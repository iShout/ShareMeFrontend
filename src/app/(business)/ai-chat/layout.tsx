import type { ReactNode } from 'react'
import { AiChatLayout } from '@/features/ai-chat/components/AiChatLayout'

// BusinessLayout waits for the browser session before rendering this segment.
export const instant = false

export default function Layout({ children }: { children: ReactNode }) {
  return <AiChatLayout>{children}</AiChatLayout>
}

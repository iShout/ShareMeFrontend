import { ConversationView } from './ConversationView'

// 会话恢复前，BusinessLayout 不渲染此页面。
export const instant = false

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params

  return <ConversationView key={conversationId} conversationId={conversationId} />
}

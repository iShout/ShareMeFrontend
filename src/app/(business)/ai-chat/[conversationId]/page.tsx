import { ChatInput } from '@/features/ai-chat/components/ChatInput'
import { Query } from '@/features/ai-chat/components/Query'
import { Reply } from '@/features/ai-chat/components/Reply'
import { sampleConversations, sampleTurns } from '@/features/ai-chat/sample-conversations'

// 会话恢复前，BusinessLayout 不渲染此页面。
export const instant = false

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  const conversation = sampleConversations.find(({ id }) => id === conversationId)
  const turns = conversation ? sampleTurns[conversation.id] ?? [] : []

  return (
    // 扣除外层的上下内边距、侧栏按钮行及其底部间距。
    <section className="flex h-[calc(100dvh-6rem)] flex-col" aria-labelledby="ai-chat-title">
      {/* 滚动区延伸到面板底部，输入框保留原有的底部间距。 */}
      <div className="-mb-6 min-h-0 flex-1 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
        <div className="flex min-h-full flex-col">
          <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-6 px-2 py-6">
            {turns.map(({ query, posts, reply }, index) => (
              <div key={`${conversationId}-${index}`} className="flex min-w-0 flex-col gap-4">
                <Query text={query} posts={posts} />
                <Reply text={reply} />
              </div>
            ))}
          </div>
          <div className="pointer-events-none sticky bottom-0 z-10 mt-auto pb-6">
            <div className="pointer-events-auto mx-auto w-full max-w-[52rem]">
              <ChatInput />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

import { WelcomeChatInput } from '@/features/ai-chat/components/WelcomeChatInput'

// 会话恢复前，BusinessLayout 不渲染此页面。
export const instant = false

export default function AiChatPage() {
  return (
    <section
      aria-labelledby="ai-chat-title"
      className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-[52rem] flex-col justify-center gap-8 pb-[12dvh]"
    >
      <h1 id="ai-chat-title" className="m-0 text-center text-2xl font-semibold lg:text-3xl">
        你好，想探索些什么？
      </h1>
      <WelcomeChatInput />
    </section>
  )
}

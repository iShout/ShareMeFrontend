'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChatInput } from '@/features/ai-chat/components/ChatInput'
import { Query, type QueryPost } from '@/features/ai-chat/components/Query'
import { Reply, ReplyStatus } from '@/features/ai-chat/components/Reply'
import { takeFirstMessage } from '@/features/ai-chat/lib/first-message'
import { streamAgent } from '@/features/ai-chat/lib/stream-agent'
import type { Message } from '@/types/aiChat'

type ConversationMessage = Message & {
  id: string
  posts?: QueryPost[]
  status?: ReplyStatus
}

export function ConversationView({ conversationId }: { conversationId: string }) {
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [sending, setSending] = useState(false)
  const activeRequest = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messageListRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const scrollArea = scrollRef.current
    const messageList = messageListRef.current
    if (!scrollArea || !messageList) return

    const scrollToLatest = () => {
      scrollArea.scrollTop = scrollArea.scrollHeight
    }

    scrollToLatest()
    if (!sending) return

    // 回复变长或输入框改变高度时，保持最新内容可见。
    const observer = new ResizeObserver(scrollToLatest)
    observer.observe(messageList)
    observer.observe(scrollArea)
    return () => observer.disconnect()
  }, [sending])

  const sendMessage = useCallback(async (content: string) => {
    if (activeRequest.current) return

    const request = new AbortController()
    const messageId = crypto.randomUUID()
    const replyId = crypto.randomUUID()
    activeRequest.current = request
    setSending(true)
    // 发请求前插入 AI 回复占位，后续片段都按 replyId 更新这一条。
    setMessages((previous) => [
      ...previous,
      { id: messageId, role: 'user', content },
      { id: replyId, role: 'assistant', content: '', status: ReplyStatus.Fetching },
    ])

    function updateReply(status: ReplyStatus, delta = '') {
      setMessages((previous) => previous.map((message) => (
        message.id === replyId
          ? { ...message, status, content: message.content + delta }
          : message
      )))
    }

    try {
      await streamAgent(
        conversationId,
        content,
        (delta) => updateReply(ReplyStatus.Generating, delta),
        request.signal,
      )
      updateReply(ReplyStatus.Done)
    } catch {
      updateReply(ReplyStatus.Error)
    } finally {
      activeRequest.current = null
      setSending(false)
    }
  }, [conversationId])

  useEffect(() => {
    let active = true

    // 把读取推迟到微任务，让 Strict Mode 首次 Effect 的清理能先取消这次读取。
    queueMicrotask(() => {
      if (!active) return
      const firstMessage = takeFirstMessage(conversationId)
      if (firstMessage !== null) void sendMessage(firstMessage)
    })

    return () => {
      active = false
      activeRequest.current?.abort()
    }
  }, [conversationId, sendMessage])

  return (
    // 扣除外层的上下内边距、侧栏按钮行及其底部间距。
    <section
      className="flex h-[calc(100dvh-6rem)] flex-col"
      aria-labelledby="ai-chat-title"
    >
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden">
        <div ref={messageListRef} className="mx-auto flex w-full max-w-[52rem] flex-col gap-4 px-2 pt-6 pb-10">
          {messages.map(({ id, role, content, posts, status }) => (
            <div
              key={id}
              data-role={role}
              className="flex min-w-0 flex-col data-[role=user]:not-first:mt-2"
            >
              {role === 'user'
                ? <Query text={content} posts={posts} />
                : <Reply text={content} status={status} />}
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 mx-auto w-full max-w-208 shrink-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-full h-8 bg-background/90 mask-[linear-gradient(to_bottom,transparent,black_80%)] backdrop-blur-[8px]"
        />
        <ChatInput onSend={sendMessage} sending={sending} />
      </div>
    </section>
  )
}

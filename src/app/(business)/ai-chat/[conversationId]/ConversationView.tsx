'use client'

import { Skeleton } from 'antd'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useConversationActions } from '@/features/ai-chat/components/AiChatLayout'
import { ChatInput } from '@/features/ai-chat/components/ChatInput'
import { Query, type QueryPost } from '@/features/ai-chat/components/Query'
import { Reply, ReplyStatus } from '@/features/ai-chat/components/Reply'
import { takeFirstMessage } from '@/features/ai-chat/lib/first-message'
import { fetchConversationHistory, streamAgent } from '@/features/ai-chat/lib/stream-agent'
import usePostDetail from '@/features/post/hooks/use-post-detail'
import { useRequireAuth } from '@/features/auth/hooks/use-auth'
import { likePost, postLikeCancel } from '@/api/post'
import type { Message, PostSource } from '@/types/aiChat'

type ConversationMessage = Message & {
  id: string
  posts?: QueryPost[]
  status?: ReplyStatus
}

export function ConversationView({ conversationId }: { conversationId: string }) {
  const { createConversation, applyConversationTitle } = useConversationActions()
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [historyStatus, setHistoryStatus] = useState<'initializing' | 'loading' | 'settled'>('initializing')
  const [sending, setSending] = useState(false)
  const initialized = useRef(false)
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
  }, [historyStatus, sending])

  const sendMessage = useCallback(async (content: string, isNewConversation = false) => {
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
      if (isNewConversation) {
        await createConversation(conversationId, content, request.signal)
      }
      request.signal.throwIfAborted()
      const sources = await streamAgent(
        conversationId,
        content,
        (delta) => updateReply(ReplyStatus.Generating, delta),
        request.signal,
        (title) => applyConversationTitle(conversationId, title),
      )
      setMessages((previous) => previous.map((message) => (
        message.id === replyId
          ? { ...message, status: ReplyStatus.Done, sources }
          : message
      )))
    } catch {
      updateReply(ReplyStatus.Error)
    } finally {
      activeRequest.current = null
      setSending(false)
    }
  }, [applyConversationTitle, conversationId, createConversation])

  useEffect(() => {
    const historyRequest = new AbortController()
    const { signal } = historyRequest

    // 把读取推迟到微任务，让 Strict Mode 首次 Effect 的清理能先取消这次读取。
    queueMicrotask(() => {
      if (signal.aborted || initialized.current) return
      const firstMessage = takeFirstMessage(conversationId)
      if (firstMessage !== null) {
        initialized.current = true
        setHistoryStatus('settled')
        void sendMessage(firstMessage, true)
        return
      }

      setHistoryStatus('loading')
      void fetchConversationHistory(conversationId, signal)
        .then((history) => {
          if (signal.aborted) return

          initialized.current = true
          setMessages(history.map((message, index) => ({ ...message, id: `history-${index}` })))
        })
        .catch((error: unknown) => {
          if (!signal.aborted) console.error('读取对话历史失败', error)
        })
        .finally(() => {
          if (!signal.aborted) setHistoryStatus('settled')
        })
    })

    return () => {
      historyRequest.abort()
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
          {historyStatus === 'loading' && (
            <div role="status">
              <span className="sr-only">正在加载对话记录</span>
              <div aria-hidden="true" className="flex flex-col gap-6">
                <div className="w-2/5 self-end rounded-3xl bg-navigation-hover px-4 py-3">
                  <Skeleton active round title={false} paragraph={{ rows: 1, width: '100%' }} />
                </div>
                <div className="w-4/5 sm:w-3/4">
                  <Skeleton active round title={false} paragraph={{ rows: 3, width: ['100%', '88%', '60%'] }} />
                </div>
              </div>
            </div>
          )}
          {messages.map(({ id, role, content, posts, status, sources }) => (
            <div
              key={id}
              data-role={role}
              className="flex min-w-0 flex-col data-[role=user]:not-first:mt-2"
            >
              {role === 'user'
                ? <Query text={content} posts={posts} />
                : (
                  <>
                    <Reply text={content} status={status} />
                    {sources && sources.length > 0 && (
                      <ul aria-label="参考帖子" className="mt-3 flex w-full min-w-0 list-none flex-col items-start gap-1 p-0">
                        {sources.map((source) => (
                          <PostSourceRow key={source.postId} source={source} />
                        ))}
                      </ul>
                    )}
                  </>
                )}
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 mx-auto w-full max-w-208 shrink-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-full h-8 bg-background/90 mask-[linear-gradient(to_bottom,transparent,black_80%)] backdrop-blur-[8px]"
        />
        <ChatInput onSend={sendMessage} sending={historyStatus !== 'settled' || sending} />
      </div>
    </section>
  )
}

function PostSourceRow({ source }: { source: PostSource }) {
  const requireAuth = useRequireAuth()
  const [like, setLike] = useState({ isLiked: false, likeCount: 0 })
  const [updating, setUpdating] = useState(false)
  const likeRequest = useRef({ pending: false, version: 0 })
  const { openPostDetail, modal } = usePostDetail(source.postId, {
    ...like,
    updating,
    onToggle: toggleLike,
  })

  async function toggleLike() {
    if (likeRequest.current.pending || !requireAuth()) return
    likeRequest.current.pending = true
    likeRequest.current.version += 1
    setUpdating(true)
    try {
      if (like.isLiked) await postLikeCancel(source.postId)
      else await likePost(source.postId)
      setLike((previous) => ({
        isLiked: !previous.isLiked,
        likeCount: Math.max(0, previous.likeCount + (previous.isLiked ? -1 : 1)),
      }))
    } catch {
      // 复用请求层的错误提示。
    } finally {
      likeRequest.current.pending = false
      setUpdating(false)
    }
  }

  function openSource() {
    const { pending, version } = likeRequest.current
    openPostDetail((post) => {
      // 与点赞请求重叠的详情响应不覆盖当前点赞状态。
      if (pending || version !== likeRequest.current.version) return
      setLike({ isLiked: post.isLiked, likeCount: post.likeCount })
    })
  }

  return (
    <li className="min-w-0 max-w-full">
      <button
        type="button"
        title={source.title}
        className="inline-flex min-h-0 max-w-full cursor-pointer items-center justify-start gap-1.5 rounded-none bg-transparent px-0 py-1 text-left text-sm leading-6 text-muted transition-colors hover:text-primary focus-visible:text-primary focus-visible:underline focus-visible:underline-offset-4 focus-visible:outline-none"
        onClick={openSource}
      >
        <span className="sr-only">查看原帖 </span>
        <span className="min-w-0 truncate">参考：{source.title || '查看原帖'}</span>
        <svg
          aria-hidden="true"
          className="size-3.5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>
      {modal}
    </li>
  )
}

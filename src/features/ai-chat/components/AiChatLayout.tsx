'use client'

import { SearchOutlined } from '@ant-design/icons'
import { Button, Input } from 'antd'
import Link from 'next/link'
import { useRouter, useSelectedLayoutSegment } from 'next/navigation'
import { Suspense, useId, useState, type ReactNode } from 'react'
import { sampleConversations } from '../sample-conversations'

function ChatIcon({ name }: { name: 'new-conversation' | 'sidebar-open' | 'sidebar-close' }) {
  return (
    <span
      aria-hidden="true"
      className="block size-5 bg-current mask-contain mask-center mask-no-repeat"
      style={{ maskImage: `url(/icons/ai-chat/${name}.svg)` }}
    />
  )
}

function ConversationHistory() {
  const conversationId = useSelectedLayoutSegment()

  return (
    <nav aria-label="对话历史" className="flex flex-col items-stretch gap-1">
      {sampleConversations.map(({ id, title }) => (
        <Link
          key={id}
          href={`/ai-chat/${id}`}
          title={title}
          aria-current={id === conversationId ? 'page' : undefined}
          className="truncate rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-navigation-hover hover:no-underline aria-[current=page]:bg-primary-hover aria-[current=page]:font-medium aria-[current=page]:text-accent"
        >
          {title}
        </Link>
      ))}
    </nav>
  )
}

function ConversationTitle() {
  const conversationId = useSelectedLayoutSegment()
  if (conversationId === null) return null

  const title = sampleConversations.find(({ id }) => id === conversationId)?.title ?? '新对话'

  return (
    <h1 id="ai-chat-title" className="m-0 truncate text-center text-lg font-semibold" title={title}>
      {title}
    </h1>
  )
}

export function AiChatLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const sidebarId = useId()
  const router = useRouter()
  const toggleLabel = sidebarOpen ? '收起对话历史' : '展开对话历史'

  function startNewConversation() {
    router.push('/ai-chat')
  }

  return (
    <div className="@container flex min-h-dvh [--chat-sidebar-width:min(16rem,max(0px,calc(100cqw-4rem)))]">
      <aside
        id={sidebarId}
        aria-label="聊天侧栏"
        inert={!sidebarOpen}
        className="group flex w-0 shrink-0 justify-end overflow-hidden bg-navigation transition-[width] duration-250 ease-out data-[open=true]:w-(--chat-sidebar-width) motion-reduce:transition-none"
        data-open={sidebarOpen}
      >
        <div className="w-(--chat-sidebar-width) shrink-0 px-4 py-6 opacity-0 transition-opacity duration-250 ease-out group-data-[open=true]:opacity-100 motion-reduce:transition-none">
          <Input
            size="large"
            type="search"
            variant="filled"
            aria-label="搜索对话内容"
            placeholder="搜索对话内容"
            style={{ height: 46, borderRadius: 999, paddingInline: 20 }}
            prefix={<SearchOutlined aria-hidden="true" className="text-muted" />}
          />
          <Button
            type="text"
            icon={<ChatIcon name="new-conversation" />}
            className="mt-3 h-10 w-full justify-start rounded-lg font-medium text-foreground hover:bg-navigation-hover"
            onClick={startNewConversation}
          >
            新对话
          </Button>
          <div className="mt-3 border-t border-divider pt-3">
            <Suspense fallback={null}>
              <ConversationHistory />
            </Suspense>
          </div>
        </div>
      </aside>

      <div data-sidebar-open={sidebarOpen} className="min-w-0 flex-1 border-s border-transparent px-4 py-6 data-[sidebar-open=true]:border-divider lg:px-6">
        <div className="mb-2 grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-1">
          <div className="flex items-center gap-1">
            <Button
              type="text"
              size="large"
              aria-label={toggleLabel}
              title={toggleLabel}
              aria-controls={sidebarId}
              aria-expanded={sidebarOpen}
              className="rounded-lg text-foreground hover:bg-navigation-hover"
              icon={<ChatIcon name={sidebarOpen ? 'sidebar-close' : 'sidebar-open'} />}
              onClick={() => setSidebarOpen((open) => !open)}
            />
            {!sidebarOpen && (
              <Button
                type="text"
                size="large"
                aria-label="新对话"
                title="新对话"
                className="rounded-lg text-foreground hover:bg-navigation-hover"
                icon={<ChatIcon name="new-conversation" />}
                onClick={startNewConversation}
              />
            )}
          </div>
          <Suspense fallback={null}>
            <ConversationTitle />
          </Suspense>
        </div>
        {children}
      </div>
    </div>
  )
}

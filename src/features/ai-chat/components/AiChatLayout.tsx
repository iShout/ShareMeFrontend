'use client'

import { SearchOutlined } from '@ant-design/icons'
import { Button, Input, Modal } from 'antd'
import Link from 'next/link'
import { useRouter, useSelectedLayoutSegment } from 'next/navigation'
import { createContext, Suspense, useCallback, useContext, useEffect, useId, useState, type ReactNode } from 'react'
import { getConversationList, newChat, updateTitle } from '@/api/aiChat'
import type { AiConversationListItem } from '@/types/aiChat'
import type { PageResponse } from '@/types/common'

const ConversationActionsContext = createContext<{
  createConversation: (id: string, content: string, signal: AbortSignal) => Promise<void>
  applyConversationTitle: (id: string, title: string) => void
} | null>(null)

export function useConversationActions() {
  const actions = useContext(ConversationActionsContext)
  if (!actions) throw new Error('useConversationActions 必须在 AiChatLayout 内部使用')
  return actions
}

function ChatIcon({ name }: { name: 'new-conversation' | 'sidebar-open' | 'sidebar-close' }) {
  return (
    <span
      aria-hidden="true"
      className="block size-5 bg-current mask-contain mask-center mask-no-repeat"
      style={{ maskImage: `url(/icons/ai-chat/${name}.svg)` }}
    />
  )
}

function ConversationHistory({ conversations, onRename }: {
  conversations: AiConversationListItem[]
  onRename: (conversation: AiConversationListItem) => void
}) {
  const conversationId = useSelectedLayoutSegment()

  return (
    <nav aria-label="对话历史" className="flex flex-col items-stretch gap-1">
      {conversations.map((conversation) => (
        <Link
          key={conversation.id}
          href={`/ai-chat/${encodeURIComponent(conversation.id)}`}
          title={conversation.title}
          aria-current={conversation.id === conversationId ? 'page' : undefined}
          aria-keyshortcuts="F2"
          className="truncate rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-navigation-hover hover:no-underline aria-[current=page]:bg-primary-hover aria-[current=page]:font-medium aria-[current=page]:text-accent"
          onClick={(event) => {
            if (event.detail > 1) event.preventDefault()
          }}
          onDoubleClick={() => onRename(conversation)}
          onKeyDown={(event) => {
            if (event.key === 'F2') onRename(conversation)
          }}
        >
          {conversation.title}
        </Link>
      ))}
    </nav>
  )
}

function ConversationTitle({ conversations, newConversation }: {
  conversations: AiConversationListItem[]
  newConversation: AiConversationListItem | null
}) {
  const conversationId = useSelectedLayoutSegment()
  if (conversationId === null) return null

  const title = conversations.find(({ id }) => id === conversationId)?.title
    ?? (newConversation?.id === conversationId ? newConversation.title : '新对话')

  return (
    <h1 id="ai-chat-title" className="m-0 truncate text-center text-lg font-semibold">
      {title}
    </h1>
  )
}

export function AiChatLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [listRequest, setListRequest] = useState({ page: 1 })
  const [completedRequest, setCompletedRequest] = useState<typeof listRequest | null>(null)
  const [conversationPage, setConversationPage] = useState<PageResponse<AiConversationListItem> | null>(null)
  const [newConversation, setNewConversation] = useState<AiConversationListItem | null>(null)
  const [editingConversation, setEditingConversation] = useState<AiConversationListItem | null>(null)
  const [savingTitle, setSavingTitle] = useState(false)
  const sidebarId = useId()
  const router = useRouter()
  const toggleLabel = sidebarOpen ? '收起对话历史' : '展开对话历史'
  const conversations = conversationPage?.items ?? []

  useEffect(() => {
    const { page } = listRequest
    const controller = new AbortController()
    const { signal } = controller

    void getConversationList({ page, size: 20 }, { signal, showErrorMessage: false })
      .then((response) => {
        if (signal.aborted) return

        setConversationPage((previous) => {
          if (page === 1 || !previous) return response

          const items = new Map([...previous.items, ...response.items].map((item) => [item.id, item]))
          return { ...response, items: [...items.values()] }
        })
      })
      .catch((error: unknown) => {
        if (!signal.aborted) console.error('获取会话列表失败', error)
      })
      .finally(() => {
        if (!signal.aborted) setCompletedRequest(listRequest)
      })

    return () => controller.abort()
  }, [listRequest])

  const createConversation = useCallback(async (id: string, content: string, signal: AbortSignal) => {
    const query = content.trim()
    const characters = Array.from(query)
    const title = characters.length > 10 ? characters.slice(0, 10).join('') + '...' : query
    const conversation = { id, title }
    setNewConversation(conversation)

    try {
      await newChat(conversation, { signal, showErrorMessage: false })
      setListRequest({ page: 1 })
    } catch (error) {
      if (!signal.aborted) console.error('创建会话失败', error)
    }
  }, [])

  const applyConversationTitle = useCallback((id: string, title: string) => {
    setNewConversation((previous) => previous?.id === id ? { id, title } : previous)
    setConversationPage((previous) => previous && {
      ...previous,
      items: previous.items.map((item) => item.id === id ? { ...item, title } : item),
    })
    setListRequest({ page: 1 })
  }, [])

  async function saveConversationTitle() {
    if (!editingConversation || savingTitle) return
    const title = editingConversation.title.trim()
    if (!title) return

    setSavingTitle(true)
    try {
      await updateTitle({ id: editingConversation.id, title }, { showErrorMessage: false })
      setEditingConversation(null)
      setListRequest({ page: 1 })
    } catch (error) {
      console.error('更新会话标题失败', error)
    } finally {
      setSavingTitle(false)
    }
  }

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
        <div className="flex h-dvh w-(--chat-sidebar-width) shrink-0 flex-col px-4 py-6 opacity-0 transition-opacity duration-250 ease-out group-data-[open=true]:opacity-100 motion-reduce:transition-none">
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
            className="mt-3 h-10 w-full shrink-0 justify-start rounded-lg font-medium text-foreground hover:bg-navigation-hover"
            onClick={startNewConversation}
          >
            新对话
          </Button>
          <div className="mt-3 min-h-0 overflow-y-auto border-t border-divider pt-3">
            <Suspense fallback={null}>
              <ConversationHistory conversations={conversations} onRename={setEditingConversation} />
            </Suspense>
            {conversationPage && (
              conversationPage.page < conversationPage.totalPages ? (
                <Button
                  color="primary"
                  variant="text"
                  size="small"
                  className="mt-1 w-full text-xs"
                  loading={completedRequest !== listRequest}
                  onClick={() => setListRequest({ page: conversationPage.page + 1 })}
                >
                  加载更多
                </Button>
              ) : (
                <span className="mt-1 block py-1 text-center text-xs text-muted/95">
                  暂无更多对话
                </span>
              )
            )}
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
            <ConversationTitle conversations={conversations} newConversation={newConversation} />
          </Suspense>
        </div>
        <ConversationActionsContext.Provider value={{ createConversation, applyConversationTitle }}>
          {children}
        </ConversationActionsContext.Provider>
      </div>

      <Modal
        title="修改对话标题"
        open={editingConversation !== null}
        destroyOnHidden
        okText="确认"
        cancelText="取消"
        confirmLoading={savingTitle}
        okButtonProps={{ disabled: !editingConversation?.title.trim() }}
        cancelButtonProps={{ disabled: savingTitle }}
        onOk={saveConversationTitle}
        onCancel={() => {
          if (!savingTitle) setEditingConversation(null)
        }}
      >
        <Input
          autoFocus
          aria-label="对话标题"
          maxLength={160}
          disabled={savingTitle}
          value={editingConversation?.title ?? ''}
          onChange={(event) => {
            if (editingConversation) {
              setEditingConversation({ ...editingConversation, title: event.target.value })
            }
          }}
        />
      </Modal>
    </div>
  )
}

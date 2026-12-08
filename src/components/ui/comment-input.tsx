'use client'

import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import { CloseOutlined, SendOutlined } from '@ant-design/icons'
import { Button, Flex, Input, Typography, type InputRef } from 'antd'
import { useRequireAuth } from '@/features/auth/hooks/use-auth'
import { httpRequest } from '@/lib/http'

export type CommentReplyTarget = { commentId: number; name: string }

export function CommentInput({ postId, replyTarget, onCancelReply, onSent, className, children }: {
  postId: number
  replyTarget?: CommentReplyTarget
  onCancelReply: () => void
  onSent: () => void
  className?: string
  children?: ReactNode
}) {
  const requireAuth = useRequireAuth()
  const input = useRef<InputRef>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const content = draft.trim()

  useEffect(() => {
    if (replyTarget) input.current?.focus()
  }, [replyTarget])

  async function sendComment(event: SubmitEvent<HTMLElement>) {
    event.preventDefault()
    if (!content || sending || !requireAuth()) return

    const body = new URLSearchParams({ postId: String(postId), commentContent: content })
    if (replyTarget) body.set('replyToCommentId', String(replyTarget.commentId))

    setSending(true)
    try {
      await httpRequest<number>('/comments/create', body, { method: 'POST' })
      setDraft('')
      onSent()
    } catch {
      // 请求层会显示失败提示，保留草稿。
    } finally {
      setSending(false)
    }
  }

  return (
    <Flex vertical gap={6} className={className}>
      {replyTarget && (
        <Flex align="center" gap={4}>
          <Typography.Text type="secondary" ellipsis>回复 @{replyTarget.name}</Typography.Text>
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined />}
            aria-label="取消回复"
            disabled={sending}
            onClick={onCancelReply}
          />
        </Flex>
      )}
      <Flex align="center" gap={12} wrap>
        <Flex component="form" flex={1} align="center" className="min-w-28" onSubmit={sendComment}>
          <Input
            ref={input}
            value={draft}
            disabled={sending}
            aria-label={replyTarget ? '回复内容' : '评论内容'}
            placeholder={replyTarget ? '写下你的回复…' : '说点什么…'}
            size="large"
            variant="outlined"
            className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-sm/6 text-muted"
            onChange={(event) => setDraft(event.target.value)}
          />
          <div
            data-visible={Boolean(content)}
            inert={!content}
            className="group -my-1 w-0 shrink-0 overflow-clip py-1 transition-[width] duration-220 ease-out data-[visible=true]:w-12 motion-reduce:transition-none"
          >
            <Button
              type="primary"
              size="large"
              shape="circle"
              htmlType="submit"
              icon={<SendOutlined />}
              aria-label={replyTarget ? '发送回复' : '发送评论'}
              loading={sending}
              className="ml-1 translate-x-2 scale-75 opacity-0 transition-[translate,scale,opacity] duration-220 ease-[cubic-bezier(0.2,1.45,0.5,1)] group-data-[visible=true]:translate-x-0 group-data-[visible=true]:scale-100 group-data-[visible=true]:opacity-100 motion-reduce:transition-none"
            />
          </div>
        </Flex>
        {children}
      </Flex>
    </Flex>
  )
}

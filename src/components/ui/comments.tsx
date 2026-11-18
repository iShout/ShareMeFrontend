'use client'

import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import { CloseOutlined, CommentOutlined, SendOutlined } from '@ant-design/icons'
import { Avatar, Button, Flex, Input, Pagination, Skeleton, Tag, Typography, type InputRef } from 'antd'
import dayjs from 'dayjs'
import Translate from '@/features/ai-chat/components/Translate'
import { useAuth, useRequireAuth } from '@/features/auth/hooks/use-auth'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import { AuthSessionStatus } from '@/features/auth/types'
import { HttpError, httpRequest } from '@/lib/http'
import type { PageResponse } from '@/types/common'

const COMMENTS_PAGE_SIZE = 20
const REPLIES_PAGE_SIZE = 10

type CommentData = {
  userId: number
  avatar: string | null
  postId: number
  commentId: number
  commentContent: string
  createdAt: string
}

type Reply = CommentData & {
  username: string
  rootCommentId: number
  replyToCommentId: number
  replyToNickname: string | null
}

type TopComment = CommentData & {
  nickname: string
  replyCount: number
  childrenComments: Reply[]
}

type ReplyTarget = { commentId: number; name: string }

type CommentsProps = {
  postId: number
  postAuthorId: number
  children?: ReactNode
  actions?: ReactNode
}

type CommentsResult = {
  key: string
  data?: PageResponse<TopComment>
  needsLogin?: boolean
}

export default function Comments({ postId, postAuthorId, children, actions }: CommentsProps) {
  const { session } = useAuth()
  const requireAuth = useRequireAuth()
  const sessionStatus = session.status
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<CommentsResult>()
  const [draft, setDraft] = useState('')
  const [replyTarget, setReplyTarget] = useState<ReplyTarget>()
  const [sending, setSending] = useState(false)
  const input = useRef<InputRef>(null)
  const list = useRef<HTMLDivElement>(null)
  const requestKey = [postId, page, revision, sessionStatus, session.user?.id].join(':')
  const current = result?.key === requestKey ? result : undefined

  useEffect(() => {
    if (sessionStatus === AuthSessionStatus.Loading) return

    const controller = new AbortController()
    httpRequest<PageResponse<TopComment>>(
      '/comments',
      { postId, page, size: COMMENTS_PAGE_SIZE },
      { signal: controller.signal, showErrorMessage: false },
    )
      .then((data) => setResult({ key: requestKey, data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          key: requestKey,
          needsLogin: sessionStatus !== AuthSessionStatus.Authenticated &&
            error instanceof HttpError && error.status === 401,
        })
      })

    return () => controller.abort()
  }, [page, postId, requestKey, sessionStatus])

  const reload = () => setRevision((value) => value + 1)

  function startReply(target: ReplyTarget) {
    if (!requireAuth()) return
    setReplyTarget(target)
    input.current?.focus()
  }

  async function sendComment(event: SubmitEvent<HTMLElement>) {
    event.preventDefault()
    const content = draft.trim()
    if (!content || sending || !requireAuth()) return

    const body = new URLSearchParams({ postId: String(postId), commentContent: content })
    if (replyTarget) body.set('replyToCommentId', String(replyTarget.commentId))

    setSending(true)
    try {
      await httpRequest<number>('/comments/create', body, { method: 'POST' })
      setDraft('')
      setReplyTarget(undefined)
      if (!replyTarget) setPage(1)
      reload()
    } catch {
      // HTTP 层会显示发送错误，保留输入内容供重试。
    } finally {
      setSending(false)
    }
  }

  const commentPage = current?.data
  const hasDraft = draft.trim().length > 0

  return (
    <>
      <Flex vertical className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
        {children}
        <Flex
          ref={list}
          vertical
          gap={24}
          className="min-h-37.5 shrink-0 py-6"
          role="region"
          aria-label="评论列表"
          aria-busy={!current}
        >
          {!current ? (
            <>
              <Skeleton active avatar={{ size: 36 }} title={{ width: 88 }} paragraph={{ rows: 2 }} />
              <Skeleton active avatar={{ size: 36 }} title={{ width: 72 }} paragraph={{ rows: 2 }} />
            </>
          ) : commentPage ? (
            commentPage.items.length ? (
              <>
                {commentPage.items.map((comment) => (
                  <CommentThread
                    key={comment.commentId}
                    comment={comment}
                    postAuthorId={postAuthorId}
                    onReply={startReply}
                  />
                ))}
                {commentPage.totalPages > 1 && (
                  <Pagination
                    align="center"
                    size="small"
                    current={page}
                    pageSize={commentPage.size}
                    total={commentPage.total}
                    showSizeChanger={false}
                    onChange={(nextPage) => {
                      setPage(nextPage)
                      list.current?.scrollIntoView({ block: 'start' })
                    }}
                  />
                )}
              </>
            ) : (
              <Typography.Text type="secondary" className="m-auto">暂无评论</Typography.Text>
            )
          ) : (
            <Flex vertical align="center" gap={4} className="m-auto" role="status">
              <Typography.Text type="secondary">
                {current.needsLogin ? '登录后查看评论' : '评论加载失败'}
              </Typography.Text>
              <Button type="link" size="small" onClick={current.needsLogin ? requireAuth : reload}>
                {current.needsLogin ? '登录' : '重试'}
              </Button>
            </Flex>
          )}
        </Flex>
      </Flex>

      <Flex vertical gap={6} className="shrink-0 px-5 py-3">
        {replyTarget && (
          <Flex align="center" gap={4}>
            <Typography.Text type="secondary" ellipsis>回复 @{replyTarget.name}</Typography.Text>
            <Button
              type="text"
              size="small"
              icon={<CloseOutlined />}
              aria-label="取消回复"
              disabled={sending}
              onClick={() => setReplyTarget(undefined)}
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
              data-visible={hasDraft}
              inert={!hasDraft}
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
          {actions}
          {commentPage && (
            <Flex align="center" gap={4} aria-label={commentPage.total + ' 条顶级评论'}>
              <CommentOutlined className="text-xl" />
              <Typography.Text>{commentPage.total}</Typography.Text>
            </Flex>
          )}
        </Flex>
      </Flex>
    </>
  )
}

function CommentThread({
  comment,
  postAuthorId,
  onReply,
}: {
  comment: TopComment
  postAuthorId: number
  onReply: (target: ReplyTarget) => void
}) {
  const [replyPage, setReplyPage] = useState<PageResponse<Reply>>()
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController>(null)

  useEffect(() => () => request.current?.abort(), [])

  async function loadReplies(page: number) {
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const data = await httpRequest<PageResponse<Reply>>(
        '/comments/replies',
        { postId: comment.postId, rootCommentId: comment.commentId, page, size: REPLIES_PAGE_SIZE },
        { signal: controller.signal },
      )
      setReplyPage(data)
    } catch {
      // 加载失败时保留当前预览或分页结果。
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  const replies = replyPage?.items ?? comment.childrenComments
  const hiddenCount = comment.replyCount - comment.childrenComments.length

  return (
    <Flex vertical gap={12}>
      <CommentRow comment={comment} postAuthorId={postAuthorId} onReply={onReply} />
      {(replies.length > 0 || hiddenCount > 0 || replyPage) && (
        <Flex vertical gap={12} className="ps-12" aria-busy={loading}>
          {replies.map((reply) => (
            <CommentRow key={reply.commentId} comment={reply} postAuthorId={postAuthorId} onReply={onReply} />
          ))}
          {replyPage ? (
            <Flex vertical align="start" gap={4}>
              {replyPage.totalPages > 1 && (
                <Pagination
                  size="small"
                  simple
                  disabled={loading}
                  current={replyPage.page}
                  pageSize={replyPage.size}
                  total={replyPage.total}
                  onChange={loadReplies}
                />
              )}
              <Button type="link" size="small" className="px-0" disabled={loading} onClick={() => setReplyPage(undefined)}>
                收起回复
              </Button>
            </Flex>
          ) : hiddenCount > 0 && (
            <Button type="link" size="small" className="self-start px-0" loading={loading} onClick={() => loadReplies(1)}>
              展开 {hiddenCount} 条回复
            </Button>
          )}
        </Flex>
      )}
    </Flex>
  )
}

function CommentRow({
  comment,
  postAuthorId,
  onReply,
}: {
  comment: TopComment | Reply
  postAuthorId: number
  onReply: (target: ReplyTarget) => void
}) {
  const isReply = 'username' in comment
  const name = isReply ? comment.username : comment.nickname
  const replyTo = isReply && comment.replyToCommentId !== comment.rootCommentId
    ? comment.replyToNickname
    : null

  return (
    <Flex align="start" gap={12}>
      <Avatar size={isReply ? 28 : 36} src={getAvatarImageUrl(comment.avatar)} alt="" className="shrink-0" />
      <Flex vertical gap={4} className="min-w-0 flex-1">
        <Flex align="center" gap={6}>
          <Typography.Text type="secondary" ellipsis>{name}</Typography.Text>
          {comment.userId === postAuthorId && <Tag variant="filled" className="m-0">作者</Tag>}
        </Flex>
        <Translate
          key={comment.commentContent}
          prefix={replyTo && <Typography.Text type="secondary">回复 @{replyTo}：</Typography.Text>}
        >
          {comment.commentContent}
        </Translate>
        <Flex align="center" gap={8}>
          <Typography.Text type="secondary" className="text-xs">
            <time dateTime={comment.createdAt.replace(' ', 'T')}>
              {dayjs(comment.createdAt).format('YYYY-MM-DD HH:mm')}
            </time>
          </Typography.Text>
          <Button
            type="text"
            size="small"
            icon={<CommentOutlined />}
            onClick={() => onReply({ commentId: comment.commentId, name })}
          >
            回复
          </Button>
        </Flex>
      </Flex>
    </Flex>
  )
}

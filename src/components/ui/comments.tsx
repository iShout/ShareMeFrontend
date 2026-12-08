'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CommentOutlined } from '@ant-design/icons'
import { Avatar, Button, Flex, Pagination, Skeleton, Tag, Typography } from 'antd'
import dayjs from 'dayjs'
import Translate from '@/features/ai-chat/components/Translate'
import { useAuth, useRequireAuth } from '@/features/auth/hooks/use-auth'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import { AuthSessionStatus } from '@/features/auth/types'
import { HttpError, httpRequest } from '@/lib/http'
import type { PageResponse } from '@/types/common'
import { CommentInput, type CommentReplyTarget } from './comment-input'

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
  const [replyTarget, setReplyTarget] = useState<CommentReplyTarget>()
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

  function startReply(target: CommentReplyTarget) {
    if (!requireAuth()) return
    setReplyTarget(target)
  }

  function handleCommentSent() {
    if (!replyTarget) setPage(1)
    setReplyTarget(undefined)
    reload()
  }

  const commentPage = current?.data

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

      <CommentInput
        postId={postId}
        replyTarget={replyTarget}
        onCancelReply={() => setReplyTarget(undefined)}
        onSent={handleCommentSent}
        className="shrink-0 px-5 py-3"
      >
        {actions}
        {commentPage && (
          <Flex align="center" gap={4} aria-label={commentPage.total + ' 条顶级评论'}>
            <CommentOutlined className="text-xl" />
            <Typography.Text>{commentPage.total}</Typography.Text>
          </Flex>
        )}
      </CommentInput>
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
  onReply: (target: CommentReplyTarget) => void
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
  onReply: (target: CommentReplyTarget) => void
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

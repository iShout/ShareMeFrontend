import { useEffect, useState } from 'react'
import { CommentOutlined } from '@ant-design/icons'
import { App, Avatar, Button } from 'antd'
import type { Notification } from '@/api/notifications'
import { followUser, getUserDetail, unfollowUser } from '@/api/user'
import { CommentInput, type CommentReplyTarget } from '@/components/ui/comment-input'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import { NotificationPostCover } from './notification-post-cover'

const actions = {
  POST_COMMENT: '评论了你的帖子',
  POST_LIKE: '点赞了你的帖子',
  POST_SAVE: '收藏了你的帖子',
  USER_FOLLOWED: '开始关注你了',
}

export function NotificationItem({ notification, onRead }: {
  notification: Notification
  onRead: () => void
}) {
  const { actorId, actorNickname, actorAvatarUrl, createdAt, type, postId, commentId, commentContent } = notification
  const name = actorNickname || 'ShareMe 用户'

  return (
    <li className="flex items-start gap-4 pt-5">
      <Avatar size={44} src={getAvatarImageUrl(actorAvatarUrl)} alt="" className="shrink-0" />
      <div className="flex min-w-0 flex-1 items-start justify-between gap-4 border-b border-divider pb-5">
        <div className="min-w-0 flex-1 wrap-break-word">
          <div className="text-base font-semibold">{name}</div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
            <span>{actions[type]}</span>
            <time dateTime={createdAt}>{createdAt.slice(0, 10)}</time>
          </div>
          {type === 'POST_COMMENT' && (
            <>
              <p className="mt-2 mb-0 text-sm leading-6 text-foreground">{commentContent ?? '该评论已删除'}</p>
              {commentId !== null && commentContent !== null && (
                <CommentReply postId={postId} commentId={commentId} name={name} onRead={onRead} />
              )}
            </>
          )}
        </div>
        {type === 'USER_FOLLOWED' ? (
          <FollowBackButton userId={actorId} onRead={onRead} />
        ) : (
          <NotificationPostCover postId={postId} onOpen={onRead} />
        )}
      </div>
    </li>
  )
}

function CommentReply({ postId, commentId, name, onRead }: {
  postId: number
  commentId: number
  name: string
  onRead: () => void
}) {
  const { message } = App.useApp()
  const [replyTarget, setReplyTarget] = useState<CommentReplyTarget>()

  return (
    <>
      <Button
        className="mt-3"
        shape="round"
        icon={<CommentOutlined aria-hidden="true" />}
        aria-expanded={Boolean(replyTarget)}
        onClick={() => {
          if (!replyTarget) onRead()
          setReplyTarget(replyTarget ? undefined : { commentId, name })
        }}
      >
        回复
      </Button>
      {replyTarget && (
        <CommentInput
          className="mt-3 max-w-sm"
          postId={postId}
          replyTarget={replyTarget}
          onCancelReply={() => setReplyTarget(undefined)}
          onSent={() => {
            setReplyTarget(undefined)
            void message.success('回复已发送')
          }}
        />
      )}
    </>
  )
}

function FollowBackButton({ userId, onRead }: { userId: number; onRead: () => void }) {
  const [following, setFollowing] = useState<boolean>()
  const [updating, setUpdating] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    void getUserDetail(userId)
      .then((user) => setFollowing(user.isFollowing === true))
      .catch(() => setFailed(true))
  }, [userId])

  async function toggleFollow() {
    setUpdating(true)
    try {
      await (following ? unfollowUser(userId) : followUser(userId))
      setFollowing(!following)
      onRead()
    } catch {
      // 请求层会显示失败提示。
    } finally {
      setUpdating(false)
    }
  }

  return (
    <Button
      shape="round"
      type={following ? 'default' : 'primary'}
      autoInsertSpace={false}
      className="min-w-22 shrink-0"
      loading={!failed && (following === undefined || updating)}
      disabled={failed}
      onClick={toggleFollow}
    >
      {following ? '互相关注' : '回关'}
    </Button>
  )
}

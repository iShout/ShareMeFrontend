'use client'

import { useEffect, useState } from 'react'
import { DeleteOutlined, EditOutlined, EllipsisOutlined } from '@ant-design/icons'
import { App, Button, Dropdown, Modal } from 'antd'
import { deletePost } from '@/api/post'
import { followUser, getUserDetail, unfollowUser } from '@/api/user'
import { useAuth, useRequireAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'

export type PostDetailCallbacks = {
  onEdit: (postId: number) => void
  onDelete: (postId: number) => void
}

type PostDetailActionsProps = {
  authorId: number
  postId: number
  callbacks?: PostDetailCallbacks
  onClose: () => void
}

export default function PostDetailActions({ authorId, postId, callbacks, onClose }: PostDetailActionsProps) {
  const { session } = useAuth()

  if (session.status === AuthSessionStatus.Loading) return null
  if (session.user?.id !== authorId) {
    return <FollowPostAuthor key={session.user?.id} authorId={authorId} signedIn={Boolean(session.user)} />
  }
  if (!callbacks) return null
  return <ManagePost postId={postId} callbacks={callbacks} onClose={onClose} />
}

function ManagePost({ postId, callbacks, onClose }: {
  postId: number
  callbacks: PostDetailCallbacks
  onClose: () => void
}) {
  const { message } = App.useApp()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      await deletePost(postId)
      setConfirmOpen(false)
      onClose()
      callbacks.onDelete(postId)
      void message.success('帖子已删除')
    } catch {
      // 请求层会显示失败提示，保留确认弹窗供重试。
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="relative">
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        getPopupContainer={(trigger) => trigger.parentElement ?? trigger.ownerDocument.body}
        styles={{ root: { width: 'max-content', minWidth: 112, whiteSpace: 'nowrap' } }}
        menu={{
          items: [
            { key: 'edit', label: '编辑', icon: <EditOutlined aria-hidden /> },
            { key: 'delete', label: '删除', icon: <DeleteOutlined aria-hidden />, danger: true },
          ],
          onClick: ({ key, domEvent }) => {
            domEvent.stopPropagation()
            if (key === 'delete') setConfirmOpen(true)
            else {
              onClose()
              callbacks.onEdit(postId)
            }
          },
        }}
      >
        <Button type="text" shape="circle" icon={<EllipsisOutlined />} aria-label="帖子操作" />
      </Dropdown>
      <Modal
        open={confirmOpen}
        title="删除这篇帖子？"
        okText="删除"
        okButtonProps={{ danger: true }}
        cancelText="取消"
        cancelButtonProps={{ disabled: deleting }}
        confirmLoading={deleting}
        closable={false}
        centered
        onCancel={() => setConfirmOpen(false)}
        onOk={handleDelete}
      >
        删除后，其他人将无法查看这篇帖子。
      </Modal>
    </div>
  )
}

function FollowPostAuthor({ authorId, signedIn }: { authorId: number; signedIn: boolean }) {
  const requireAuth = useRequireAuth()
  const [isFollowing, setIsFollowing] = useState<boolean | null>(signedIn ? null : false)
  const [updating, setUpdating] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    if (!signedIn) return
    let active = true
    getUserDetail(authorId)
      .then((author) => {
        if (active) setIsFollowing(author.isFollowing === true)
      })
      .catch(() => {
        if (active) setLoadFailed(true)
      })
    return () => { active = false }
  }, [authorId, signedIn])

  async function toggleFollow() {
    if (!requireAuth()) return
    setUpdating(true)
    try {
      if (isFollowing) await unfollowUser(authorId)
      else await followUser(authorId)
      setIsFollowing(!isFollowing)
    } catch {
      // 请求层会显示失败提示。
    } finally {
      setUpdating(false)
    }
  }

  if (loadFailed) return null

  return (
    <Button
      color={isFollowing ? 'default' : 'primary'}
      variant={isFollowing ? 'outlined' : 'solid'}
      shape="round"
      autoInsertSpace={false}
      className={`w-20 px-[18px]! ${isFollowing ? 'border-neutral-200! bg-transparent! text-neutral-600! shadow-none! hover:border-neutral-400!' : ''}`}
      aria-label={isFollowing ? '已关注，点击取消关注' : undefined}
      loading={isFollowing === null || updating}
      onClick={toggleFollow}
    >
      {isFollowing ? '已关注' : '关注'}
    </Button>
  )
}

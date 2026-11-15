'use client'

import { Button, Image, Input } from 'antd'
import { useId, useRef, useState, type ReactNode } from 'react'
import UserTag from '@/components/ui/user-tag'
import { HTTP_CONFIG } from '@/config/http'
import { getAvatarImageUrl } from '@/features/auth/lib/avatar'
import type { PostPreviewData } from '@/types/post'
import { MessageActions, MessageMarkdown } from './MessageContent'

export type QueryPost = Pick<PostPreviewData, 'postId' | 'image' | 'title' | 'userId' | 'username' | 'nickname' | 'avatar'>

function QueryPostPreview({ posts }: { posts: QueryPost[] }) {
  const [expanded, setExpanded] = useState(false)
  const additionalPostsId = useId()
  const [first, ...rest] = posts
  const hasMultiple = rest.length > 0

  return (
    <div className="flex w-full flex-wrap justify-end gap-3">
      <div className="relative max-w-full">
        {hasMultiple && !expanded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 -translate-x-1 -rotate-4 rounded-2xl border border-divider bg-navigation-hover"
          />
        )}
        <PostCard post={first}>
          {hasMultiple && (
            <Button
              type="text"
              size="small"
              shape="round"
              aria-label={expanded ? '收起笔记' : `展开 ${posts.length} 篇笔记`}
              aria-controls={additionalPostsId}
              aria-expanded={expanded}
              className="absolute right-2 bottom-2 bg-foreground/85 px-2 text-xs text-white hover:bg-foreground hover:text-white"
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded ? '收起' : `${posts.length} 篇`}
            </Button>
          )}
        </PostCard>
      </div>
      {hasMultiple && (
        <div id={additionalPostsId} hidden={!expanded} className="max-w-full">
          {expanded && (
            <div className="flex flex-wrap justify-end gap-3">
              {rest.map((post) => <PostCard key={post.postId} post={post} />)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function PostCard({ post, children }: { post: QueryPost; children?: ReactNode }) {
  const image = post.image?.startsWith('/posts/') ? `${HTTP_CONFIG.baseURL}${post.image}` : post.image
  const user = {
    id: post.userId,
    username: post.username,
    nickname: post.nickname || post.username,
    avatarUrl: getAvatarImageUrl(post.avatar),
  }

  return (
    <div className="relative w-36 max-w-full overflow-hidden rounded-2xl border border-divider bg-navigation p-1">
      {(image || children) && (
        <div className="relative aspect-square overflow-hidden rounded-xl bg-navigation-hover">
          {image && (
            <Image
              src={image}
              alt=""
              loading="lazy"
              width="100%"
              height="100%"
              preview={false}
              styles={{ image: { objectFit: 'cover' } }}
            />
          )}
          {children}
        </div>
      )}
      <div className="space-y-2 px-2 py-2">
        {post.title && <p className="m-0 line-clamp-2 text-sm font-medium text-foreground">{post.title}</p>}
        <UserTag user={user} className="min-w-0 text-xs text-muted [&_p]:truncate [&_p]:text-inherit" />
      </div>
    </div>
  )
}

export function Query({ text, posts = [] }: { text: string; posts?: QueryPost[] }) {
  const [editedText, setEditedText] = useState<string | null>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const content = editedText ?? text

  return (
    <article
      aria-label="用户提问"
      className={`group/message ms-auto flex max-w-full flex-col items-end gap-2 sm:max-w-4/5 ${draft === null ? 'w-fit' : 'w-lg'}`}
    >
      {posts.length > 0 && <QueryPostPreview posts={posts} />}
      {draft === null ? (
        <>
          <div className="max-w-full rounded-3xl bg-navigation-hover px-4 py-2.5 text-sm/6 text-foreground sm:text-base/7">
            <MessageMarkdown text={content} ref={contentRef} />
          </div>
          <MessageActions text={content} contentRef={contentRef} onEdit={() => setDraft(content)} />
        </>
      ) : (
        <form
          className="w-full rounded-3xl border border-divider bg-navigation p-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!draft.trim()) return

            setEditedText(draft)
            setDraft(null)
          }}
        >
          <Input.TextArea
            aria-label="编辑提问内容"
            autoFocus
            autoSize={{ minRows: 2, maxRows: 8 }}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDraft(null)}>取消</Button>
            <Button type="primary" htmlType="submit" disabled={!draft.trim()}>保存</Button>
          </div>
        </form>
      )}
    </article>
  )
}

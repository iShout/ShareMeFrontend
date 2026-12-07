'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Masonry, Skeleton } from 'antd'
import type { RequestOptions } from '@/lib/http'
import type { PageRequest, PageResponse } from '@/types/common'
import PostPreview from '@/features/post/components/post-preview'
import { rememberPostEditSource } from '@/features/post/lib/post-mutations'
import type { PostPreviewData } from '@/types/post'

const PAGE_SIZE = 10
const LOADING_ITEMS = Array.from({ length: 4 }, (_, index) => ({
  key: `loading-${index}`,
  data: null,
}))

type PostFeedProps = {
  loadPage: (params: PageRequest, options?: RequestOptions) => Promise<PageResponse<PostPreviewData>>
  label: string
  emptyText?: string
}

type FeedState = {
  posts: PostPreviewData[]
  nextPage: number | null
  status: 'loading' | 'ready' | 'error'
}

export default function PostFeed({ loadPage, label, emptyText = '暂无帖子' }: PostFeedProps) {
  const router = useRouter()
  const [feed, setFeed] = useState<FeedState>({ posts: [], nextPage: 1, status: 'loading' })
  const { posts, nextPage, status } = feed
  const feedRef = useRef<HTMLElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const scrollAnchor = useRef<{ deletedPostId: number; card: HTMLElement; top: number } | null>(null)

  useEffect(() => {
    if (status !== 'loading' || nextPage === null) return
    const controller = new AbortController()
    const { signal } = controller

    loadPage({ size: PAGE_SIZE, page: nextPage }, { signal, showErrorMessage: false })
      .then((response) => {
        if (signal.aborted) return
        setFeed((current) => {
          if (current.status !== 'loading' || current.nextPage !== nextPage) return current
          const loadedIds = new Set(current.posts.map(({ postId }) => postId))
          return {
            posts: [...current.posts, ...response.items.filter(({ postId }) => !loadedIds.has(postId))],
            nextPage: response.page < response.totalPages ? response.page + 1 : null,
            status: 'ready',
          }
        })
      })
      .catch(() => {
        if (signal.aborted) return
        setFeed((current) => current.status === 'loading' && current.nextPage === nextPage
          ? { ...current, status: 'error' }
          : current)
      })

    return () => controller.abort()
  }, [nextPage, loadPage, status])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || status !== 'ready' || nextPage === null) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        // 触发后先断开观察，下一页加载完成再恢复。
        observer.disconnect()
        setFeed((current) => ({ ...current, status: 'loading' }))
      },
      { rootMargin: '0px 0px 400px 0px' }, // 距离底部 400px 时提前加载。
    )
    observer.observe(sentinel)

    return () => {
      observer.disconnect()
    }
  }, [status, nextPage])

  function handleEdit(postId: number) {
    rememberPostEditSource(postId, (patch) => {
      setFeed((current) => ({
        ...current,
        posts: current.posts.map((post) => post.postId === postId ? { ...post, ...patch } : post),
      }))
    })
    router.push(`/post/${postId}/edit`)
  }

  function handleDelete(postId: number) {
    scrollAnchor.current = null
    const cards = feedRef.current?.querySelectorAll<HTMLElement>('[data-post-id]') ?? []
    for (const card of cards) {
      if (card.dataset.postId === String(postId)) continue
      const { top, bottom } = card.getBoundingClientRect()
      if (bottom > 0 && top < window.innerHeight) {
        scrollAnchor.current = { deletedPostId: postId, card, top }
        break
      }
    }

    setFeed((current) => {
      const posts = current.posts.filter((post) => post.postId !== postId)
      return {
        posts,
        // 删除会让服务端后续数据前移，从仍有空位的那一页继续。
        nextPage: current.nextPage === null ? null : Math.min(current.nextPage, Math.floor(posts.length / PAGE_SIZE) + 1),
        status: current.status === 'loading' ? 'ready' : current.status,
      }
    })
  }

  const items = posts.map((post) => ({ key: post.postId, data: post }))

  return (
    <section ref={feedRef} className="w-full min-w-0" aria-label={label}>
      <Masonry<PostPreviewData | null>
        columns={{ xs: 2, sm: 2, md: 3, lg: 4, xl: 4 }}
        gutter={[24, 32]}
        fresh
        items={status === 'loading' ? [...items, ...LOADING_ITEMS] : items}
        itemRender={({ data }) =>
          data ? (
            <div data-post-id={data.postId}>
              <PostPreview postData={data} detailCallbacks={{ onEdit: handleEdit, onDelete: handleDelete }} />
            </div>
          ) : <PostSkeleton />
        }
        onLayoutChange={(layout) => {
          const anchor = scrollAnchor.current
          if (!anchor || layout.some(({ key }) => key === anchor.deletedPostId)) return
          scrollAnchor.current = null
          window.scrollBy(0, anchor.card.getBoundingClientRect().top - anchor.top)
        }}
      />

      {/* 观察这个底部标记，判断是否需要加载下一页。 */}
      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
      <div
        className="flex min-h-24 items-center justify-center gap-3 text-sm text-muted"
        role="status"
      >
        {status === 'loading' && <span className="sr-only">加载中…</span>}
        {status === 'error' && (
          <button
            type="button"
            className="min-h-0 bg-transparent px-2 py-1 text-primary"
            onClick={() => setFeed((current) => ({ ...current, status: 'loading' }))}
          >
            加载失败，点击重试
          </button>
        )}
        {status === 'ready' && nextPage === null &&
          (posts.length === 0 ? emptyText : '已经到底了')}
      </div>
    </section>
  )
}

function PostSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton.Node
        active
        styles={{
          root: { display: 'block', width: '100%', aspectRatio: '3 / 4' },
          content: { width: '100%', height: '100%', borderRadius: 18 },
        }}
      />
      <div className="mt-3 px-3">
        <Skeleton
          active
          title={false}
          paragraph={{ rows: 2, width: ['85%', '45%'] }}
          styles={{ paragraph: { margin: 0 } }}
        />
      </div>
    </div>
  )
}

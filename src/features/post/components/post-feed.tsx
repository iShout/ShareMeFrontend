'use client'

import { useEffect, useRef, useState } from 'react'
import { Masonry, Skeleton } from 'antd'
import type { RequestOptions } from '@/lib/http'
import type { PageRequest, PageResponse } from '@/types/common'
import PostPreview from '@/features/post/components/post-preview'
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

export default function PostFeed({ loadPage, label, emptyText = '暂无帖子' }: PostFeedProps) {
  const [posts, setPosts] = useState<PostPreviewData[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [hasMore, setHasMore] = useState(true)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // loading 时请求当前页；重试只切换状态，不增加页码。
  useEffect(() => {
    if (status !== 'loading') return
    const controller = new AbortController()
    const { signal } = controller

    loadPage({ size: PAGE_SIZE, page: currentPage }, { signal, showErrorMessage: false })
      .then((response) => {
        if (signal.aborted) return

        // 新一页追加到已有帖子后面，保留已浏览的内容。
        setPosts((previous) => [...previous, ...response.items])
        setHasMore(response.page < response.totalPages)
        setStatus('ready')
      })
      .catch(() => {
        if (!signal.aborted) setStatus('error')
      })

    return () => controller.abort()
  }, [currentPage, loadPage, status])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || status !== 'ready' || !hasMore) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        // 触发后先断开观察，下一页加载完成再恢复。
        observer.disconnect()
        setStatus('loading')
        setCurrentPage((page) => page + 1)
      },
      { rootMargin: '0px 0px 400px 0px' }, // 距离底部 400px 时提前加载。
    )
    observer.observe(sentinel)

    return () => {
      observer.disconnect()
    }
  }, [status, hasMore])

  const items = posts.map((post) => ({ key: post.postId, data: post }))

  return (
    <section className="w-full min-w-0" aria-label={label}>
      <Masonry<PostPreviewData | null>
        columns={{ xs: 2, sm: 2, md: 3, lg: 4, xl: 4 }}
        gutter={[24, 32]}
        fresh
        items={status === 'loading' ? [...items, ...LOADING_ITEMS] : items}
        itemRender={({ data }) =>
          data ? <PostPreview postData={data} /> : <PostSkeleton />
        }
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
            onClick={() => setStatus('loading')}
          >
            加载失败，点击重试
          </button>
        )}
        {status === 'ready' && !hasMore &&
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

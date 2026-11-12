'use client'

import { useEffect, useRef, useState } from 'react'
import { Input, Masonry } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { getPostsList } from '@/api/post'
import PostPreview from '@/features/post/components/post-preview'
import type { PostPreviewData } from '@/types/post'

const PAGE_SIZE = 10

export default function PostList() {
  const [posts, setPosts] = useState<PostPreviewData[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [hasMore, setHasMore] = useState(true)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // loading 时请求当前页；重试只切换状态，不增加页码。
  useEffect(() => {
    if (status !== 'loading') return
    let active = true

    getPostsList({ size: PAGE_SIZE, page: currentPage })
      .then((response) => {
        if (!active) return

        // 新一页追加到已有帖子后面，保留已浏览的内容。
        setPosts((previous) => [...previous, ...response.items])
        setHasMore(response.page < response.totalPages)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })

    // 忽略离开页面或开发模式 effect 重跑前发出的旧请求。
    return () => {
      active = false
    }
  }, [currentPage, status])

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

  return (
    <section className="min-w-0" aria-label="发现帖子">
      <div className="mx-auto mb-10 w-full md:w-1/2">
        <Input
          aria-label="搜索帖子"
          placeholder="搜索感兴趣的内容"
          prefix={<SearchOutlined className="text-muted" />}
          variant="filled"
          size="large"
          style={{ height: 46, borderRadius: 999, paddingInline: 20 }}
        />
      </div>

      <Masonry<PostPreviewData>
        columns={{ xs: 2, sm: 2, md: 3, lg: 4, xl: 4 }}
        gutter={[24, 32]}
        fresh
        items={posts.map((post) => ({ key: post.postId, data: post }))}
        itemRender={({ data }) => <PostPreview postData={data} />}
      />

      {/* 观察这个底部标记，判断是否需要加载下一页。 */}
      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
      <div
        className="flex min-h-24 items-center justify-center gap-3 text-sm text-muted"
        role="status"
      >
        {status === 'loading' && <span>加载中…</span>}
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
          (posts.length === 0 ? '暂无帖子' : '已经到底了')}
      </div>
    </section>
  )
}

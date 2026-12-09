'use client'

import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { useCallback, useState } from 'react'
import { getPostsList } from '@/api/post'
import PostFeed from '@/features/post/components/post-feed'
import PostSort from '@/features/post/components/post-sort'
import type { PostListSort } from '@/types/post'

export default function PostList() {
  const [sort, setSort] = useState<PostListSort>('DEFAULT')
  const loadPage = useCallback<typeof getPostsList>(
    (params, options) => getPostsList({ ...params, sort }, options),
    [sort],
  )

  return (
    <div className="min-w-0">
      <div className="mx-auto mb-10 flex items-center gap-2 md:w-1/2">
        <Input
          aria-label="搜索帖子"
          className="min-w-0 flex-1"
          placeholder="搜索感兴趣的内容"
          prefix={<SearchOutlined className="text-muted" />}
          variant="filled"
          size="large"
          style={{ height: 46, borderRadius: 999, paddingInline: 20 }}
        />
        <PostSort value={sort} onChange={setSort} />
      </div>

      <PostFeed key={sort} loadPage={loadPage} label="发现帖子" emptyText={sort === 'HOT' ? '暂无热门帖子' : undefined} />
    </div>
  )
}

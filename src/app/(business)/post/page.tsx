'use client'

import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { getPostsList } from '@/api/post'
import PostFeed from '@/features/post/components/post-feed'

export default function PostList() {
  return (
    <div className="min-w-0">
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

      <PostFeed loadPage={getPostsList} label="发现帖子" />
    </div>
  )
}

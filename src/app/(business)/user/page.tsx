// 个人中心页面
'use client'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { Image, Segmented } from 'antd'
import { useEffect, useState } from 'react'
import { getMeDetail } from '@/api/user'
import './user.css'
import PostPreview from '@/features/post/components/post-preview'

import type { MeDetailResponse } from '@/types/user'
import type { PostPreviewData } from '@/types/post'

const POST_PLACEHOLDER = '/preview-placeholder2.jpg'

enum Tabs {
  Note,
  Saves,
  Likes,
  Explore,
}

export default function User() {
  const { session } = useAuth()
  const { status } = session
  if (status !== AuthSessionStatus.Authenticated) return
  const { avatar, user } = session

  const previewData: PostPreviewData = {
    image: POST_PLACEHOLDER,
    postId: 1,
    content: '测试测试测试测试测试测试测试didiidididdidi',
    userId: 1,
    nickname: user.nickname!,
    username: user.username!,
    avatar,
    likeCount: 12,
    isLiked: true,
  }
  return (
    <div className="flex flex-col justify-center">
      <PersonalBrief />

      <div className="flex-1 flex flex-col items-center">
        <Segmented
          className="profile-tabs"
          options={[
            { label: '笔记', value: Tabs.Note },
            { label: '收藏', value: Tabs.Saves },
            { label: '点赞', value: Tabs.Likes },
            { label: '浏览记录', value: Tabs.Explore },
          ]}
          defaultValue={Tabs.Note}
          shape="round"
          size="large"
          style={{ background: 'transparent' }}
          onChange={(value) => {
            // 根据 value 切换下方列表
            console.log(value)
          }}
        />

        <div className="w-70">
          <PostPreview postData={previewData}></PostPreview>
        </div>
      </div>
    </div>
  )
}

const PersonalBrief = () => {
  const { session } = useAuth()
  const { user } = session
  const [meInfo, setMeInfo] = useState<MeDetailResponse>()

  useEffect(() => {
    getMeDetail().then((res) => {
      setMeInfo(res)
    })
  }, [])

  if (session.status !== AuthSessionStatus.Authenticated) {
    return null
  }
  return (
    <div className="flex flex-row justify-center gap-10 mt-15 mb-4">
      <Image
        src={session.avatar}
        width={180}
        style={{ borderRadius: '50%', objectFit: 'cover' }}
      ></Image>
      <div className="flex flex-col justify-center">
        <p className="text-[32px] font-bold mb-0">{user?.nickname}</p>
        <p className="text-[13px]">用户名：{user?.username}</p>
        <p>{meInfo?.bio || '还没有简介'}</p>
        <div className="flex flex-row gap-4">
          <p>{meInfo?.followers} 关注</p>
          <p>{meInfo?.followings} 粉丝</p>
          <p>{meInfo?.likes} 获赞</p>
          <p>{meInfo?.saves} 收藏</p>
        </div>
      </div>
    </div>
  )
}

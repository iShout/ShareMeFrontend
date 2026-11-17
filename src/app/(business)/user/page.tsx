// 个人中心页面
'use client'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import { EditOutlined } from '@ant-design/icons'
import { App, Button, Image, Segmented, Upload } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import { getMyPostsList, getPostsList } from '@/api/post'
import { getMeDetail } from '@/api/user'
import './user.css'
import PostFeed from '@/features/post/components/post-feed'
import AvatarCropModal from '@/features/user/components/avatar-crop-modal'

import type { RequestOptions } from '@/lib/http'
import type { PageRequest } from '@/types/common'
import type { MeDetailResponse } from '@/types/user'

enum Tabs {
  Note = 'NOTE',
  Saves = 'SAVES',
  Likes = 'LIKES',
  History = 'HISTORY',
}

const TAB_LABELS = {
  [Tabs.Note]: '笔记',
  [Tabs.Saves]: '收藏',
  [Tabs.Likes]: '点赞',
  [Tabs.History]: '浏览记录',
}
const TAB_OPTIONS = Object.values(Tabs).map((value) => ({
  label: TAB_LABELS[value],
  value,
}))

export default function User() {
  const { session } = useAuth()
  const [tab, setTab] = useState(Tabs.Note)
  const userId = session.user?.id
  const loadPage = useCallback(
    (params: PageRequest, options?: RequestOptions) =>
      tab === Tabs.Note
        ? getPostsList({ ...params, userId }, options)
        : getMyPostsList(tab, params, options),
    [tab, userId],
  )

  if (session.status !== AuthSessionStatus.Authenticated) return null
  return (
    <div className="flex flex-col justify-center">
      <PersonalBrief />

      <div className="flex flex-1 flex-col items-center gap-4">
        <Segmented<Tabs>
          className="profile-tabs"
          options={TAB_OPTIONS}
          value={tab}
          shape="round"
          size="large"
          style={{ background: 'transparent' }}
          onChange={setTab}
        />

        <PostFeed
          key={`${userId}:${tab}`}
          loadPage={loadPage}
          label={TAB_LABELS[tab]}
          emptyText={`暂无${TAB_LABELS[tab]}`}
        />
      </div>
    </div>
  )
}

const PersonalBrief = () => {
  const { session, changeAvatar, isUploadingAvatar } = useAuth()
  const { message } = App.useApp()
  const { user } = session
  const [meInfo, setMeInfo] = useState<MeDetailResponse>()
  const [avatarSource, setAvatarSource] = useState<File | null>(null)

  useEffect(() => {
    void getMeDetail()
      .then(setMeInfo)
      .catch(() => {
        // 请求错误和会话失效由全局处理。
      })
  }, [])

  if (session.status !== AuthSessionStatus.Authenticated) {
    return null
  }

  async function saveAvatar(file: File) {
    try {
      await changeAvatar(file)
      setAvatarSource(null)
      void message.success('头像已更新')
    } catch {
      // 请求失败由全局提示显示，保留裁剪结果供重试。
    }
  }

  return (
    <div className="flex flex-row justify-center gap-10 mt-15 mb-4">
      <div className="relative size-[180px] shrink-0">
        <Image
          src={session.avatar}
          alt="个人头像"
          width={180}
          height={180}
          classNames={{ root: 'overflow-hidden rounded-full', image: 'object-cover' }}
        />
        <div className="absolute right-3 bottom-3">
          <Upload
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            showUploadList={false}
            disabled={isUploadingAvatar}
            beforeUpload={(file) => {
              if (file.size > 0) setAvatarSource(file)
              else void message.error('请选择有效的图片')
              return Upload.LIST_IGNORE
            }}
          >
            <Button
              aria-label="编辑头像"
              shape="circle"
              icon={<EditOutlined />}
              loading={isUploadingAvatar}
              className="shadow-sm"
            />
          </Upload>
        </div>
      </div>
      {avatarSource && (
        <AvatarCropModal
          file={avatarSource}
          onCancel={() => setAvatarSource(null)}
          onSave={saveAvatar}
        />
      )}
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

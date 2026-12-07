'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, App, Button, Form, Input, Radio, Skeleton } from 'antd'
import type { UploadFile } from 'antd'
import { getCategories, getPostDetail, listPostImages, syncPostImages, updatePost } from '@/api/post'
import { HTTP_CONFIG } from '@/config/http'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { AuthSessionStatus } from '@/features/auth/types'
import PostImageUpload from '@/features/post/components/post-image-upload'
import PostMarkdownEditor from '@/features/post/components/post-markdown-editor'
import PostPreview from '@/features/post/components/post-preview'
import { takePostEditSource, updateEditedPost } from '@/features/post/lib/post-mutations'
import { preparePostImages } from '@/features/post/lib/prepare-post-images'
import type { CategoryResponse, CreatePostRequest, PostDetailResponse, PostImageResponse } from '@/types/post'

type LoadedPost = {
  post: PostDetailResponse
  images: PostImageResponse[]
  categories: CategoryResponse[]
}

export default function PostEditForm({ postId }: { postId: string }) {
  const { session } = useAuth()
  const router = useRouter()
  if (session.status !== AuthSessionStatus.Authenticated) return null

  function returnToFeed() {
    if (takePostEditSource(postId)) router.back()
    else router.replace('/post')
  }

  return (
    <PostEditor
      key={`${postId}:${session.user.id}:${router.bfcacheId}`}
      postId={postId}
      viewerId={session.user.id}
      onReturn={returnToFeed}
    />
  )
}

function PostEditor({ postId, viewerId, onReturn }: {
  postId: string
  viewerId: number
  onReturn: () => void
}) {
  const [data, setData] = useState<LoadedPost>()
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal, showErrorMessage: false }
    Promise.all([getPostDetail(postId, options), listPostImages(postId, options), getCategories(options)])
      .then(([post, images, categories]) => {
        if (!controller.signal.aborted) setData({ post, images, categories })
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true)
      })
    return () => controller.abort()
  }, [postId, attempt])

  if (loadFailed) {
    return (
      <Alert
        type="error"
        title="帖子加载失败"
        showIcon
        action={
          <div className="flex gap-2">
            <Button onClick={onReturn}>返回</Button>
            <Button onClick={() => {
              setLoadFailed(false)
              setAttempt(attempt + 1)
            }}>重试</Button>
          </div>
        }
      />
    )
  }
  if (!data) return <Skeleton active aria-busy="true" />
  if (data.post.userId !== viewerId) {
    return <Alert type="warning" title="只有作者可以编辑这篇帖子" showIcon action={<Button onClick={onReturn}>返回</Button>} />
  }

  return <LoadedPostEditForm {...data} onReturn={onReturn} />
}

function toUploadFiles(images: PostImageResponse[]): UploadFile[] {
  return images.map(({ imageId, imageUrl, sortOrder }) => ({
    uid: String(imageId),
    name: `帖子图片 ${sortOrder}`,
    url: `${HTTP_CONFIG.baseURL}${imageUrl}`,
    status: 'done',
  }))
}

function LoadedPostEditForm({ post, images, categories, onReturn }: LoadedPost & { onReturn: () => void }) {
  const [form] = Form.useForm<CreatePostRequest>()
  const { message } = App.useApp()
  const { postId, userId, username, nickname, avatar, categoryId, title, content } = post
  const selectedCategory = Form.useWatch('categoryId', form) ?? categoryId
  const previewTitle = Form.useWatch('title', form) ?? title
  const previewContent = Form.useWatch('content', form) ?? content
  const savedFields = useRef({ categoryId, title, content })
  const [savedImages, setSavedImages] = useState(images)
  const [fileList, setFileList] = useState(() => toUploadFiles(images))
  const [coverPreview, setCoverPreview] = useState<{ file: File; url: string }>()
  const firstImage = fileList[0]
  const coverFile = firstImage?.originFileObj
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    if (!coverFile) return
    const url = URL.createObjectURL(coverFile)
    const frame = requestAnimationFrame(() => setCoverPreview({ file: coverFile, url }))
    return () => {
      cancelAnimationFrame(frame)
      URL.revokeObjectURL(url)
    }
  }, [coverFile])

  async function handleSave(values: CreatePostRequest) {
    if (savingRef.current) return
    const previous = savedFields.current
    const fieldsChanged = values.categoryId !== previous.categoryId ||
      values.title !== previous.title || values.content !== previous.content
    const imagesChanged = fileList.length !== savedImages.length || fileList.some(
      ({ uid }, index) => uid !== String(savedImages[index].imageId),
    )
    if (!fieldsChanged && !imagesChanged) {
      onReturn()
      return
    }

    savingRef.current = true
    setSaving(true)
    let stage: 'prepare' | 'fields' | 'images' = 'prepare'
    let fieldsSaved = false
    try {
      const sourceFiles: File[] = []
      const imageItems = fileList.map(({ uid, originFileObj }, index) => {
        const sortOrder = index + 1
        if (!originFileObj) return { imageId: Number(uid), sortOrder }
        const newFileIndex = sourceFiles.length
        sourceFiles.push(originFileObj)
        return { newFileIndex, sortOrder }
      })
      const files = sourceFiles.length > 0 ? await preparePostImages(sourceFiles) : []

      if (fieldsChanged) {
        stage = 'fields'
        await updatePost(postId, values)
        savedFields.current = values
        fieldsSaved = true
        updateEditedPost(String(postId), { title: values.title, content: values.content })
      }
      if (imagesChanged) {
        stage = 'images'
        const updatedImages = await syncPostImages(postId, { images: imageItems }, files, { showErrorMessage: false })
        setSavedImages(updatedImages)
        setFileList(toUploadFiles(updatedImages))
        updateEditedPost(String(postId), { image: updatedImages[0]?.imageUrl })
      }
      void message.success('帖子已保存')
      if (window.location.pathname === `/post/${postId}/edit`) onReturn()
    } catch (error) {
      const reason = error instanceof Error ? error.message : '请重试'
      if (stage === 'prepare') void message.error(reason)
      if (stage === 'images') {
        void message.error(`${fieldsSaved ? '文字已保存，' : ''}图片保存失败：${reason}`)
      }
      // 文字更新失败由请求层提示，表单保留供重试。
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="min-w-0" aria-label="编辑帖子">
        <Form<CreatePostRequest>
          id="post-edit-form"
          form={form}
          disabled={saving}
          layout="vertical"
          size="large"
          requiredMark={false}
          initialValues={{ categoryId, title, content }}
          onFinish={handleSave}
        >
          <Form.Item name="categoryId" rules={[{ required: true, message: '请选择帖子分类' }]} className="mb-6">
            <Radio.Group aria-label="帖子分类" className="flex min-h-10 flex-wrap items-center gap-2">
              {!categories.some(({ id }) => id === categoryId) && (
                <Radio.Button value={categoryId} disabled>原分类（已停用）</Radio.Button>
              )}
              {categories.map((category) => (
                <Radio.Button
                  key={category.id}
                  value={category.id}
                  className={`inline-flex! h-10! items-center! justify-center! rounded-full! border-0! px-5! text-center! text-base! leading-none! shadow-none! before:hidden! ${
                    selectedCategory === category.id
                      ? 'bg-primary-hover! font-semibold text-accent!'
                      : 'bg-transparent! text-muted! hover:text-accent!'
                  }`}
                >
                  {category.name}
                </Radio.Button>
              ))}
            </Radio.Group>
          </Form.Item>

          <PostImageUpload fileList={fileList} onChange={setFileList} disabled={saving} mode="edit" />

          <Form.Item name="title" label="标题" rules={[{ required: true, whitespace: true, message: '请输入标题' }]}>
            <Input placeholder="填写帖子标题" maxLength={30} showCount />
          </Form.Item>

          <PostMarkdownEditor content={previewContent} disabled={saving} />
        </Form>
      </section>

      <aside className="min-w-0 p-5 xl:sticky xl:top-10">
        <div className="mx-auto w-full max-w-70 rounded-2xl bg-navigation">
          <PostPreview postData={{
            userId,
            username,
            nickname,
            avatar: avatar ?? '',
            title: previewTitle,
            content: previewContent,
            image: firstImage?.url ?? (coverPreview?.file === coverFile ? coverPreview?.url : undefined),
          }} />
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-divider pt-5">
          <Button type="primary" className="bg-primary" size="large" shape="round" htmlType="submit" form="post-edit-form" loading={saving} block>
            保存
          </Button>
          <Button size="large" shape="round" onClick={onReturn} disabled={saving} block>取消</Button>
        </div>
      </aside>
    </div>
  )
}

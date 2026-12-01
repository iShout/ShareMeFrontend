'use client'

import { useEffect, useRef, useState } from 'react'
import { SaveOutlined } from '@ant-design/icons'
import { App, Button, Form, Input, Radio, Select } from 'antd'
import type { UploadFile } from 'antd'
import PostGenerator from '@/features/ai-chat/components/PostGenerator'
import PostPreview from '@/features/post/components/post-preview'
import PostImageUpload from '@/features/post/components/post-image-upload'
import { preparePostImages } from '@/features/post/lib/prepare-post-images'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { getCategories, createNewPost, syncPostImages } from '@/api/post'

import { AuthSessionStatus } from '@/features/auth/types'
import type {
  CategoryResponse,
  PostPreviewData,
  CreatePostRequest,
} from '@/types/post'

// post表单数据type
type PostFormValues = {
  categoryId: number
  title: string
  content: string
  tags: string[]
}

const TAG_OPTIONS = ['日常', '美食', '旅行', '摄影', '运动', '穿搭'].map(
  (tag) => ({ label: `# ${tag}`, value: tag }),
)

export default function PostCreateForm() {
  const [form] = Form.useForm<PostFormValues>()
  const categoryId = Form.useWatch('categoryId', form)
  const title = Form.useWatch('title', form) ?? ''
  const content = Form.useWatch('content', form) ?? ''
  const { message } = App.useApp()
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [isPreparingImages, setIsPreparingImages] = useState(false)
  const publishingRef = useRef(false)
  const [createdPostId, setCreatedPostId] = useState<number | null>(null)
  const [coverUrl, setCoverUrl] = useState<string>()
  const coverPreviewRef = useRef<{ file: File; url: string } | null>(null)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [categoryState, setCategoryState] = useState<
    'loading' | 'ready' | 'error'
  >('loading')
  const [categoryReload, setCategoryReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getCategories({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setCategories(data)
        form.setFieldValue(
          'categoryId',
          data.find((category) => category.slug === 'other')?.id,
        )
        setCategoryState('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryState('error')
      })
    return () => controller.abort()
  }, [form, categoryReload])

  useEffect(() => {
    return () => {
      if (coverPreviewRef.current) {
        URL.revokeObjectURL(coverPreviewRef.current.url)
      }
    }
  }, [])

  const { session } = useAuth()
  if (session.status != AuthSessionStatus.Authenticated) return
  const { avatar, user } = session

  const previewData: Partial<Omit<PostPreviewData, 'postId'>> = {
    userId: user.id,
    username: user.username,
    nickname: user.nickname!,
    avatar,
    title,
    content,
    image: coverUrl,
    isLiked: false,
    likeCount: 0,
  }
  function updateImageList(nextFileList: UploadFile[]) {
    if (publishingRef.current) return
    setFileList(nextFileList)
    const firstFile = nextFileList[0]?.originFileObj
    if (firstFile === coverPreviewRef.current?.file) return

    // 只为首图生成预览地址，替换或移除首图时释放旧地址。
    if (coverPreviewRef.current) {
      URL.revokeObjectURL(coverPreviewRef.current.url)
    }
    const coverPreview = firstFile
      ? { file: firstFile, url: URL.createObjectURL(firstFile) }
      : null
    coverPreviewRef.current = coverPreview
    setCoverUrl(coverPreview?.url)
  }

  async function handlePublish(values: PostFormValues) {
    if (publishingRef.current || isGeneratingDraft) return

    const sourceFiles: File[] = []
    for (const image of fileList) {
      if (!image.originFileObj) {
        void message.error('无法读取图片文件，请重新选择图片')
        return
      }
      sourceFiles.push(image.originFileObj)
    }

    const { categoryId, title, content } = values
    const postData: CreatePostRequest = {
      categoryId,
      title,
      content,
    }
    publishingRef.current = true
    setIsPublishing(true)
    setIsPreparingImages(sourceFiles.length > 0)
    let postId = createdPostId
    let preparingImages = sourceFiles.length > 0

    try {
      // 创建帖子前完成全部图片校验和压缩，避免无效图片留下空帖子。
      const files = sourceFiles.length > 0 ? await preparePostImages(sourceFiles) : []
      preparingImages = false
      setIsPreparingImages(false)
      if (postId === null) {
        const post = await createNewPost(postData)
        postId = post.id
        // 图片上传失败时复用这篇帖子，避免重试创建重复帖子。
        setCreatedPostId(postId)
      }

      // 新建纯文字帖子不需要上传图片；重试时仍同步空列表，清理可能已保存的图片。
      if (files.length > 0 || createdPostId !== null) {
        await syncPostImages(
          postId,
          {
            images: files.map((_, index) => ({
              newFileIndex: index,
              sortOrder: index + 1,
            })),
          },
          files,
          { showErrorMessage: false },
        )
      }

      void message.success('帖子发布成功')
      form.setFieldsValue({ title: '', content: '', tags: [] })
      setFileList([])
      if (coverPreviewRef.current) {
        URL.revokeObjectURL(coverPreviewRef.current.url)
        coverPreviewRef.current = null
      }
      setCoverUrl(undefined)
      setCreatedPostId(null)
    } catch (error) {
      if (preparingImages) {
        void message.error(error instanceof Error ? error.message : '图片处理失败，请重试')
      } else if (postId !== null) {
        const reason = error instanceof Error ? `：${error.message}` : ''
        void message.error(`帖子已创建，图片上传失败${reason}。请重试上传图片`)
      }
      // 创建失败的提示由请求层统一显示，保留表单供用户重试。
    } finally {
      publishingRef.current = false
      setIsPreparingImages(false)
      setIsPublishing(false)
    }
  }

  function handleSaveDraft() {
    // TODO: 草稿允许不完整内容，不执行发布时的表单校验。
    void message.info('草稿保存功能待接入，当前内容尚未保存')
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* 左侧：帖子编辑。图片单独管理，文字和标签交给 Form。 */}
      <section className="min-w-0" aria-label="发布帖子">
        <Form<PostFormValues>
          id="post-create-form"
          form={form}
          disabled={isPublishing}
          layout="vertical"
          size="large"
          requiredMark={false}
          initialValues={{ title: '', content: '', tags: [] }}
          onFinish={handlePublish}
        >
          <Form.Item
            name="categoryId"
            rules={[{ required: true, message: '请选择帖子分类' }]}
            className="mb-6"
          >
            <Radio.Group
              disabled={isPublishing || createdPostId !== null}
              aria-label="帖子分类"
              aria-busy={categoryState === 'loading'}
              className="flex min-h-10 flex-wrap items-center gap-2"
            >
              {categoryState === 'loading' && (
                <span role="status" className="text-sm text-neutral-400">
                  分类加载中…
                </span>
              )}
              {categoryState === 'error' && (
                <Button
                  type="text"
                  onClick={() => {
                    setCategoryState('loading')
                    setCategoryReload((value) => value + 1)
                  }}
                >
                  分类加载失败，点击重试
                </Button>
              )}
              {categoryState === 'ready' && categories.length === 0 && (
                <span role="status" className="text-sm text-neutral-400">
                  暂无可用分类
                </span>
              )}
              {categoryState === 'ready' &&
                categories.map((category) => (
                  <Radio.Button
                    key={category.id}
                    value={category.id}
                    className={`inline-flex! h-10! items-center! justify-center! rounded-full! border-0! px-5! text-center! text-base! leading-none! shadow-none! before:hidden! ${
                      categoryId === category.id
                        ? 'bg-primary-hover! font-semibold text-accent!'
                        : 'bg-surface! text-muted! hover:text-accent!'
                    }`}
                  >
                    {category.name}
                  </Radio.Button>
                ))}
            </Radio.Group>
          </Form.Item>

          <PostImageUpload
            fileList={fileList}
            onChange={updateImageList}
            disabled={isPublishing}
          />

          <Form.Item
            name="title"
            label="标题"
            rules={[
              { required: true, whitespace: true, message: '请输入标题' },
            ]}
          >
            <Input
              placeholder="填写帖子标题"
              maxLength={30}
              showCount
              disabled={isPublishing || createdPostId !== null}
            />
          </Form.Item>

          <Form.Item
            name="content"
            label="正文"
            rules={[
              { required: true, whitespace: true, message: '请输入正文' },
            ]}
          >
            <Input.TextArea
              disabled={isPublishing || createdPostId !== null}
              placeholder="记录这篇帖子的内容…"
              rows={8}
              maxLength={1000}
              showCount
              className="resize-y"
            />
          </Form.Item>

          <Form.Item name="tags" label="标签">
            <Select
              disabled={isPublishing || createdPostId !== null}
              mode="multiple"
              allowClear
              maxCount={5}
              placeholder="选择标签，最多 5 个"
              options={TAG_OPTIONS}
            />
          </Form.Item>
        </Form>
      </section>

      {/* 右侧：实时预览当前文字和首张图片。 */}
      <aside className="min-w-0 p-5 xl:sticky xl:top-10">
        <div className="mx-auto w-full max-w-70 rounded-2xl bg-navigation">
          <PostPreview postData={previewData} />
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-divider pt-5">
          <Button
            type="primary"
            className="bg-primary"
            size="large"
            shape="round"
            htmlType="submit"
            form="post-create-form"
            loading={isPublishing}
            disabled={isGeneratingDraft || categoryState !== 'ready' || !categoryId}
            block
          >
            {isPreparingImages ? '正在处理图片…' : createdPostId !== null ? '重试上传图片' : '发布'}
          </Button>
          <div className="flex flex-row gap-3">
            <Button
              size="large"
              icon={<SaveOutlined />}
              onClick={handleSaveDraft}
              disabled={isPublishing || createdPostId !== null}
              block
              shape="round"
            >
              存为草稿
            </Button>
            <Button
              size="large"
              href="/post"
              shape="round"
              disabled={isPublishing}
              block
            >
              取消
            </Button>
          </div>
        </div>
      </aside>
      <PostGenerator
        images={fileList.flatMap(({ originFileObj }) => originFileObj ? [originFileObj] : [])}
        disabled={isPublishing || createdPostId !== null}
        generating={isGeneratingDraft}
        onGeneratingChange={setIsGeneratingDraft}
        onGenerated={(draft) => form.setFieldsValue(draft)}
      />
    </div>
  )
}

'use client'

import { DeepSeekFilled } from '@ant-design/icons'
import { App, Button, Input, Popover } from 'antd'
import { useState } from 'react'
import { preparePostImages } from '@/features/post/lib/prepare-post-images'
import './post-generator.css'

type PostDraft = { title: string; content: string }

async function generateDraft(prompt: string, images: File[]): Promise<PostDraft> {
  let payload: RequestInit
  if (images.length) {
    const body = new FormData()
    body.set('prompt', prompt)
    for (const image of await preparePostImages(images)) body.append('images', image)
    payload = { body }
  } else {
    payload = {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    }
  }

  const response = await fetch('/ai-chat/postGenerator', { method: 'POST', ...payload })
  if (!response.ok) {
    throw new Error(images.length && response.status === 400
      ? '图片参考暂不可用，图片和写作要求已保留'
      : '生成失败，请重试')
  }

  const { title, content } = await response.json()
  if (typeof title !== 'string' || typeof content !== 'string') {
    throw new Error('生成结果缺少标题或正文，请重试')
  }
  return { title, content }
}

export default function PostGenerator({
  images,
  disabled,
  generating,
  onGeneratingChange,
  onGenerated,
}: {
  images: File[]
  disabled: boolean
  generating: boolean
  onGeneratingChange: (generating: boolean) => void
  onGenerated: (draft: PostDraft) => void
}) {
  const { message } = App.useApp()
  const [open, setOpen] = useState(false)
  const [prompt, setPrompt] = useState('')
  const query = prompt.trim()

  async function handleGenerate() {
    if (!query || generating || disabled) return
    onGeneratingChange(true)
    try {
      onGenerated(await generateDraft(query, images))
      setPrompt('')
      setOpen(false)
    } catch (error) {
      void message.error(error instanceof Error ? error.message : '生成失败，请重试')
    } finally {
      onGeneratingChange(false)
    }
  }

  return (
    <div className="fixed right-6 bottom-6 z-20 xl:right-16 xl:bottom-10">
      <Popover
        trigger="click"
        placement="topRight"
        arrow={false}
        open={open}
        onOpenChange={setOpen}
        getPopupContainer={(trigger) => trigger.parentElement ?? trigger.ownerDocument.body}
        classNames={{ container: generating ? 'post-generator-generating' : undefined }}
        content={(
          <div className="flex w-[min(20rem,calc(100vw-3.5rem))] flex-col gap-3 p-1" aria-busy={generating}>
            {generating && <span className="post-generator-glow" aria-hidden="true" />}
            <div>
              <h2 className="text-base font-semibold text-foreground">不知道怎么写？让AI帮忙</h2>
              <div className="mt-1 text-xs text-muted">上传的图片会被AI作为参考</div>
            </div>
            <Input.TextArea
              aria-label="写作要求"
              placeholder="这篇帖子想重点写什么？"
              autoSize={{ minRows: 3, maxRows: 6 }}
              value={prompt}
              disabled={generating || disabled}
              onChange={(event) => setPrompt(event.target.value)}
            />
            <Button
              type="primary"
              shape="round"
              className="self-end"
              loading={generating}
              disabled={!query || disabled}
              onClick={handleGenerate}
            >
              生成
            </Button>
          </div>
        )}
      >
        <Button
          type="primary"
          shape="circle"
          size="large"
          className="size-13! shadow-md"
          icon={<DeepSeekFilled className="text-2xl" />}
          aria-label="AI 帮写"
          aria-expanded={open}
          disabled={disabled}
        />
      </Popover>
    </div>
  )
}

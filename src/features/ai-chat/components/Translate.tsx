'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Button, Flex, Typography } from 'antd'

type TranslationState =
  | { status: 'original' | 'loading' | 'failed' }
  | { status: 'translated' | 'restored'; text: string }

async function translateText(text: string): Promise<string> {
  const response = await fetch('/ai-chat/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok) {
    throw new Error(`翻译请求失败（${response.status}）`)
  }

  const { translation } = await response.json()
  if (typeof translation !== 'string' || !translation.trim()) {
    throw new Error('翻译接口未返回译文')
  }
  return translation
}

export default function Translate({
  children,
  prefix,
}: {
  children: string
  prefix?: ReactNode
}) {
  const [translation, setTranslation] = useState<TranslationState>({
    status: 'original',
  })
  const requestPending = useRef(false)
  const loading = translation.status === 'loading'
  const translated = translation.status === 'translated'

  async function toggleTranslation() {
    if (loading || requestPending.current) return
    if (translation.status === 'translated') {
      setTranslation({ status: 'restored', text: translation.text })
      return
    }
    if (translation.status === 'restored') {
      setTranslation({ status: 'translated', text: translation.text })
      return
    }

    requestPending.current = true
    setTranslation({ status: 'loading' })
    try {
      const text = await translateText(children)
      setTranslation({ status: 'translated', text })
    } catch (error) {
      console.error('[translate]', error)
      setTranslation({ status: 'failed' })
    } finally {
      requestPending.current = false
    }
  }

  return (
    <Flex vertical>
      <Typography.Text
        className="wrap-anywhere whitespace-pre-wrap"
        aria-live="polite"
      >
        {prefix}
        {translated ? translation.text : children}
      </Typography.Text>
      <Flex align="center" gap={4} wrap>
        <Button
          type="text"
          size="small"
          className="-ms-2 min-w-10 text-xs"
          loading={loading}
          aria-label={loading ? '翻译中' : undefined}
          aria-disabled={loading}
          onClick={toggleTranslation}
        >
          {!loading && (translated ? '还原' : '翻译')}
        </Button>
        {translated && (
          <Typography.Text type="secondary" className="text-xs">
            翻译由AI提供
          </Typography.Text>
        )}
        {translation.status === 'failed' && (
          <Typography.Text type="secondary" className="text-xs" role="status">
            翻译失败，请重试
          </Typography.Text>
        )}
      </Flex>
    </Flex>
  )
}

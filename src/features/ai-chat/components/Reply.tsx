'use client'

import { Spin } from 'antd'
import { useRef } from 'react'
import { MessageActions, MessageMarkdown } from './MessageContent'

export enum ReplyStatus {
  Fetching = 'fetching',
  Generating = 'generating',
  Done = 'done',
  Error = 'error',
}

export function Reply({ text, status = ReplyStatus.Done }: { text: string; status?: ReplyStatus }) {
  const contentRef = useRef<HTMLDivElement>(null)

  return (
    <article aria-label="AI 回复" className="group/message flex min-w-0 flex-col items-start gap-2 text-sm/6 text-foreground sm:text-base/7">
      {status === ReplyStatus.Fetching ? (
        <div role="status" className="flex items-center gap-2 text-sm text-muted">
          <Spin size="small" aria-hidden="true" />
          正在思考
        </div>
      ) : status === ReplyStatus.Error ? (
        <p role="alert" className="m-0 text-sm text-muted">遇到点小问题，请稍后再试</p>
      ) : (
        <>
          <div className="w-full min-w-0" aria-busy={status === ReplyStatus.Generating}>
            <MessageMarkdown text={text} ref={contentRef} />
          </div>
          {status === ReplyStatus.Generating && (
            <span role="status" className="text-sm text-muted">正在生成…</span>
          )}
          {text && <MessageActions text={text} contentRef={contentRef} />}
        </>
      )}
    </article>
  )
}

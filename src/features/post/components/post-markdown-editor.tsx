import { Form, Input } from 'antd'
import MarkdownContent from '@/components/ui/markdown-content'

export default function PostMarkdownEditor({ content, disabled }: {
  content: string
  disabled: boolean
}) {
  return (
    <>
      <section className="mb-6 min-w-0" aria-label="正文预览">
        <div className="mb-2 text-sm leading-relaxed text-foreground">正文预览</div>
        <div className="min-h-20 rounded-lg border border-divider bg-background px-4 py-3">
          {content.trim() ? (
            <MarkdownContent text={content} preserveLineBreaks openLinksInNewTab />
          ) : (
            <p className="m-0 text-sm text-muted">暂无正文</p>
          )}
        </div>
      </section>

      <Form.Item
        name="content"
        label={
          <span>
            正文 <span className="ms-1 text-xs font-normal text-neutral-500">支持markdown</span>
          </span>
        }
        rules={[{ required: true, whitespace: true, message: '请输入正文' }]}
      >
        <Input.TextArea
          disabled={disabled}
          placeholder="记录这篇帖子的内容…"
          rows={8}
          maxLength={1000}
          showCount
          className="resize-y"
        />
      </Form.Item>
    </>
  )
}

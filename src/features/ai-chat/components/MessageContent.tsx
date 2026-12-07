import { App, Button, Dropdown } from 'antd'
import { useState, type Ref } from 'react'
import MarkdownContent from '@/components/ui/markdown-content'

export function MessageMarkdown({ text, ref }: { text: string; ref: Ref<HTMLDivElement> }) {
  return (
    <MarkdownContent
      ref={ref}
      text={text}
      className="text-[color:color-mix(in_srgb,var(--foreground)_55%,var(--muted))] [&_p]:whitespace-pre-wrap"
      skipHtml
    />
  )
}

const actionClass = 'size-8 rounded-lg text-muted hover:bg-navigation-hover hover:text-foreground'
const toolbarClassName = [
  'pointer-events-none flex gap-1 opacity-0 transition-opacity motion-reduce:transition-none',
  'group-hover/message:pointer-events-auto group-hover/message:opacity-100',
  'group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100',
  'data-[menu-open=true]:pointer-events-auto data-[menu-open=true]:opacity-100',
  '[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100',
].join(' ')

function MessageActionIcon({ name }: { name: 'copy' | 'edit' | 'more' }) {
  return (
    <span
      aria-hidden="true"
      className="block size-5 bg-current mask-contain mask-center mask-no-repeat"
      style={{ maskImage: `url(/icons/ai-chat/${name}.svg)` }}
    />
  )
}

export function MessageActions({
  text,
  contentRef,
  onEdit,
}: {
  text: string
  contentRef: { current: HTMLDivElement | null }
  onEdit?: () => void
}) {
  const { message } = App.useApp()
  const [menuOpen, setMenuOpen] = useState(false)

  async function copy(content: string) {
    try {
      await navigator.clipboard.writeText(content)
      message.success('已复制')
    } catch {
      message.error('复制失败，请手动复制')
    }
  }

  return (
    <div data-menu-open={menuOpen} className={toolbarClassName}>
      <Button
        type="text"
        aria-label="复制"
        title="复制"
        icon={<MessageActionIcon name="copy" />}
        className={actionClass}
        onClick={() => copy(contentRef.current?.innerText ?? text)}
      />
      {onEdit && (
        <Button
          type="text"
          aria-label="编辑提问"
          title="编辑提问"
          icon={<MessageActionIcon name="edit" />}
          className={actionClass}
          onClick={onEdit}
        />
      )}
      <Dropdown
        trigger={['click']}
        placement={onEdit ? 'bottomRight' : 'bottomLeft'}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        menu={{
          items: [{ key: 'copy-markdown', label: '复制 Markdown 原文' }],
          onClick: () => {
            setMenuOpen(false)
            void copy(text)
          },
        }}
      >
        <Button
          type="text"
          aria-label="更多"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          title="更多"
          icon={<MessageActionIcon name="more" />}
          className={actionClass}
        />
      </Dropdown>
    </div>
  )
}

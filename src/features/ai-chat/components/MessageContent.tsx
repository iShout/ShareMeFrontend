import { App, Button, Dropdown } from 'antd'
import { useState, type Ref } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

const markdownClassName = [
  'max-w-full [overflow-wrap:anywhere] [&>*+*]:mt-3',
  'text-[color:color-mix(in_srgb,var(--foreground)_55%,var(--muted))]',
  '[&_h1]:mb-0 [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-base [&_:is(h2,h3,h4,h5,h6,strong,th)]:font-semibold',
  '[&_p]:mb-0 [&_p]:whitespace-pre-wrap [&_p]:text-inherit [&_a]:text-accent [&_a]:underline',
  '[&_blockquote]:border-s-2 [&_blockquote]:border-divider [&_blockquote]:ps-3 [&_blockquote]:text-muted [&_hr]:border-divider',
  '[&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_img]:max-w-full',
  '[&_pre]:overflow-x-auto [&_pre]:overflow-y-hidden [&_pre]:rounded-lg [&_pre]:bg-surface [&_pre]:p-3',
  '[&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-navigation-hover [&_:not(pre)>code]:px-1',
  '[&_table]:border-collapse [&_:is(th,td)]:border [&_:is(th,td)]:border-divider [&_:is(th,td)]:px-2 [&_:is(th,td)]:py-1',
  '[&_[data-footnotes]]:border-t [&_[data-footnotes]]:border-divider [&_[data-footnotes]]:pt-3',
].join(' ')

const markdownComponents: Components = {
  table: ({ children }) => (
    <div className="overflow-x-auto overflow-y-hidden">
      <table>{children}</table>
    </div>
  ),
}

export function MessageMarkdown({ text, ref }: { text: string; ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={markdownClassName}>
      <Markdown
        components={markdownComponents}
        remarkPlugins={[remarkGfm]}
        remarkRehypeOptions={{ footnoteLabel: '脚注', footnoteLabelProperties: {} }}
        skipHtml
      >
        {text}
      </Markdown>
    </div>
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

import type { Ref } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

const markdownClassName = [
  'max-w-full [overflow-wrap:anywhere] [&>*+*]:mt-3',
  '[&_h1]:mb-0 [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-base [&_:is(h2,h3,h4,h5,h6,strong,th)]:font-semibold',
  '[&_p]:mb-0 [&_p]:text-inherit [&_a]:text-accent [&_a]:underline',
  '[&_blockquote]:border-s-2 [&_blockquote]:border-divider [&_blockquote]:ps-3 [&_blockquote]:text-muted',
  '[&_hr]:border-divider [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_img]:max-w-full',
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

const markdownComponentsWithNewTabLinks: Components = {
  ...markdownComponents,
  a: (props) => {
    const attributes = { ...props }
    delete attributes.node
    const href = attributes.href || undefined
    const opensNewTab = href && !href.startsWith('#')
    return (
      <a
        {...attributes}
        href={href}
        target={opensNewTab ? '_blank' : undefined}
        rel={opensNewTab ? 'noopener noreferrer' : undefined}
      />
    )
  },
}

type MarkdownContentProps = {
  text: string
  ref?: Ref<HTMLDivElement>
  className?: string
  preserveLineBreaks?: boolean
  openLinksInNewTab?: boolean
  skipHtml?: boolean
}

export default function MarkdownContent({
  text,
  ref,
  className = 'min-w-0 text-sm leading-relaxed text-neutral-700 [&_h1]:font-semibold',
  preserveLineBreaks,
  openLinksInNewTab,
  skipHtml,
}: MarkdownContentProps) {
  return (
    <div ref={ref} className={`${markdownClassName} ${className}`}>
      <Markdown
        components={openLinksInNewTab ? markdownComponentsWithNewTabLinks : markdownComponents}
        remarkPlugins={preserveLineBreaks ? [remarkGfm, remarkBreaks] : [remarkGfm]}
        remarkRehypeOptions={{ footnoteLabel: '脚注', footnoteLabelProperties: {} }}
        skipHtml={skipHtml}
      >
        {text}
      </Markdown>
    </div>
  )
}

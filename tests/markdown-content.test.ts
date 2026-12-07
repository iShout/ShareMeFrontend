import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement, createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import MarkdownContent from '../src/components/ui/markdown-content'
import { MessageMarkdown } from '../src/features/ai-chat/components/MessageContent'

test('keeps plain-text line breaks and paragraphs in existing posts', () => {
  const html = renderToStaticMarkup(createElement(MarkdownContent, {
    text: '成都出发\r\n🚗 导航到干海子\r\n\r\n门票 50 元',
    preserveLineBreaks: true,
  }))

  assert.match(html, /<p>成都出发<br\s*\/>\s*🚗 导航到干海子<\/p>\s*<p>门票 50 元<\/p>/)
})

test('renders Markdown blocks and displays raw HTML as text', () => {
  const html = renderToStaticMarkup(createElement(MarkdownContent, {
    text: '## 徒步路线\n\n- **B 线**\n- ~~A 线~~\n\n| 路线 | 距离 |\n| --- | --- |\n| B 线 | 5 公里 |\n\n<b>原文</b>',
    preserveLineBreaks: true,
  }))

  assert.match(html, /<h2>徒步路线<\/h2>/)
  assert.match(html, /<li><strong>B 线<\/strong><\/li>/)
  assert.match(html, /<li><del>A 线<\/del><\/li>/)
  assert.match(html, /<table>[\s\S]*<td>5 公里<\/td>[\s\S]*<\/table>/)
  assert.match(html, /&lt;b&gt;原文&lt;\/b&gt;/)
})

test('keeps AI chat whitespace, HTML filtering, and link behavior', () => {
  const html = renderToStaticMarkup(createElement(MessageMarkdown, {
    text: '两行\n文字 <b>示例</b> [链接](/post)',
    ref: createRef<HTMLDivElement>(),
  }))

  assert.match(html, /<p>两行\n文字 示例 <a href="\/post">链接<\/a><\/p>/)
  assert.ok(html.includes('[&amp;_p]:whitespace-pre-wrap'))
})

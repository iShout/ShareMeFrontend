import { ArrowUpOutlined, FileTextOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, Input, Popover } from 'antd'
import { useLayoutEffect, useState } from 'react'

export function ChatInput({
  variant = 'conversation',
  sending = false,
  onSend,
}: {
  variant?: 'welcome' | 'conversation'
  sending?: boolean
  onSend?: (text: string) => void
}) {
  const [draft, setDraft] = useState('')
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [popoverKey, setPopoverKey] = useState(0)
  const canSend = !sending && draft.trim().length > 0
  const minRows = variant === 'welcome' ? 3 : 1

  useLayoutEffect(() => {
    return () => {
      // Recreate the Popover when Next.js restores this cached page.
      setPopoverOpen(false)
      setPopoverKey((key) => key + 1)
    }
  }, [])

  function sendMessage() {
    if (!canSend) return

    onSend?.(draft)
    setDraft('')
  }

  return (
    <div className="rounded-3xl border border-divider/70 bg-[color-mix(in_srgb,var(--background)_96%,black)] p-3.5 shadow-[0_8px_36px_rgb(0_0_0/0.06)] transition-colors has-[textarea:focus]:border-primary has-[textarea:focus]:bg-surface">
      <Input.TextArea
        aria-label="消息内容"
        placeholder="请输入文字..."
        variant="borderless"
        rows={minRows}
        autoSize={{ minRows, maxRows: 8 }}
        value={draft}
        className="block p-0 text-base/6 text-muted caret-primary transition-none focus:outline-none"
        onChange={(event) => setDraft(event.target.value)}
        onPressEnter={(event) => {
          if (event.shiftKey || event.nativeEvent.keyCode === 229) return

          event.preventDefault()
          sendMessage()
        }}
      />

      <div className="mt-3 flex items-center justify-between">
        <Popover
          key={popoverKey}
          trigger="click"
          placement={variant === 'welcome' ? 'bottomLeft' : 'topLeft'}
          arrow={false}
          open={popoverOpen}
          onOpenChange={setPopoverOpen}
          getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
          classNames={{ container: 'w-40 rounded-2xl border border-divider bg-surface p-1.5' }}
          content={(
            <Button
              type="text"
              icon={<FileTextOutlined aria-hidden="true" className="text-base" />}
              className="h-10 w-full justify-start rounded-xl px-3 hover:bg-navigation-hover"
              onClick={() => setPopoverOpen(false)}
            >
              上传笔记
            </Button>
          )}
        >
          <Button
            type="text"
            shape="circle"
            aria-label="添加内容"
            aria-expanded={popoverOpen}
            className="size-8 text-foreground hover:bg-navigation-hover"
            icon={<PlusOutlined className="text-xl" />}
          />
        </Popover>
        <Button
          type="primary"
          shape="circle"
          aria-label="发送消息"
          disabled={!canSend}
          className="size-8 shadow-none disabled:bg-neutral-400 disabled:text-white"
          icon={<ArrowUpOutlined className="text-base" />}
          onClick={sendMessage}
        />
      </div>
    </div>
  )
}

'use client'

import { AlignLeftOutlined, FireOutlined } from '@ant-design/icons'
import { useId, useRef, useState } from 'react'
import type { PostListSort } from '@/types/post'

const options = {
  DEFAULT: { label: '默认', Icon: AlignLeftOutlined },
  HOT: { label: '热门', Icon: FireOutlined },
}

const buttonClass = 'h-10 min-h-10 w-full gap-1.5 whitespace-nowrap rounded-full bg-transparent px-3 py-0 text-sm text-primary transition-colors duration-150 hover:bg-primary-hover focus-visible:bg-primary-hover motion-reduce:transition-none'

function SortLabel({ value }: { value: PostListSort }) {
  const { label, Icon } = options[value]
  return <><Icon aria-hidden="true" />{label}</>
}

export default function PostSort({ value, onChange }: {
  value: PostListSort
  onChange: (value: PostListSort) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionId = useId()
  const alternate = value === 'DEFAULT' ? 'HOT' : 'DEFAULT'

  function close() {
    setExpanded(false)
    triggerRef.current?.focus()
  }

  return (
    <div
      className="relative z-10 shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) close()
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`${buttonClass} relative z-10`}
        aria-label={`帖子排序，${options[value].label}`}
        aria-controls={optionId}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span key={value} className="inline-flex items-center gap-1.5 transition-[opacity,translate] duration-150 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
          <SortLabel value={value} />
        </span>
      </button>
      <div
        id={optionId}
        inert={!expanded}
        data-open={expanded}
        className="absolute inset-x-0 top-0 grid grid-rows-[0fr] rounded-3xl bg-primary-hover/40 pt-11 opacity-0 transition-[grid-template-rows,opacity] duration-150 ease-out data-[open=true]:grid-rows-[1fr] data-[open=true]:opacity-100 motion-reduce:transition-none"
      >
        <div className="min-h-0 overflow-hidden">
          <button
            type="button"
            className={`${buttonClass} focus-visible:-outline-offset-3`}
            onClick={() => {
              onChange(alternate)
              close()
            }}
          >
            <SortLabel value={alternate} />
          </button>
        </div>
      </div>
    </div>
  )
}

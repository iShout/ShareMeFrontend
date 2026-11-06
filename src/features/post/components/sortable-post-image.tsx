'use client'

import type { ReactElement } from 'react'
import { HolderOutlined } from '@ant-design/icons'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { UploadFile } from 'antd'

type SortablePostImageProps = {
  originNode: ReactElement
  file: UploadFile
  index: number
  disabled: boolean
}

export default function SortablePostImage({
  originNode,
  file,
  index,
  disabled,
}: SortablePostImageProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: file.uid, disabled })

  return (
    <div
      ref={setNodeRef}
      className="relative h-full rounded-lg"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 20 : undefined,
        opacity: isDragging ? 0.8 : 1,
      }}
    >
      {originNode}
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        disabled={disabled}
        aria-label={`调整第 ${index + 1} 张图片顺序：${file.name}`}
        aria-roledescription="可排序图片"
        title="拖动调整顺序；也可按空格键后使用方向键移动"
        className={`absolute top-1 left-1 z-10 flex size-8 touch-none items-center justify-center rounded-md bg-white/95 text-neutral-600 shadow-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <HolderOutlined aria-hidden />
      </button>
      <span className="pointer-events-none absolute bottom-1 left-1 z-10 rounded bg-black/65 px-1.5 py-0.5 text-xs text-white">
        {index === 0 ? '封面' : index + 1}
      </span>
    </div>
  )
}

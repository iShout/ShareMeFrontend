'use client'

import { useId } from 'react'
import { PlusOutlined } from '@ant-design/icons'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { App, Upload } from 'antd'
import type { UploadFile, UploadProps } from 'antd'
import SortablePostImage from './sortable-post-image'
import { POST_IMAGE_ACCEPT, validatePostImageSource } from '../lib/prepare-post-images'

type PostImageUploadProps = {
  fileList: UploadFile[]
  onChange: (files: UploadFile[]) => void
  disabled?: boolean
  mode?: 'create' | 'edit'
}

const MAX_IMAGES = 9

export default function PostImageUpload({
  fileList,
  onChange,
  disabled = false,
  mode = 'create',
}: PostImageUploadProps) {
  const { message } = App.useApp()
  const sortId = useId()
  const action = mode === 'edit' ? '保存' : '发布'
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const beforeUpload: UploadProps['beforeUpload'] = (file) => {
    try {
      validatePostImageSource(file)
    } catch (error) {
      void message.warning(error instanceof Error ? error.message : '请选择有效图片')
      return Upload.LIST_IGNORE
    }
    // 只在本地选择图片，发布时统一上传。
    return false
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (disabled || !over || active.id === over.id) return
    const fromIndex = fileList.findIndex((file) => file.uid === active.id)
    const toIndex = fileList.findIndex((file) => file.uid === over.id)
    if (fromIndex < 0 || toIndex < 0) return
    onChange(arrayMove(fileList, fromIndex, toIndex))
  }

  return (
    <div className="mb-6 rounded-2xl bg-navigation p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-sm font-medium">图片（可选）</span>
        <span className="text-xs text-neutral-500">
          {fileList.length} / {MAX_IMAGES}
        </span>
      </div>
      <DndContext
        id={sortId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              '按空格键或回车开始排序，使用方向键移动，再按空格键或回车完成，按 Escape 取消。',
          },
          announcements: {
            onDragStart: ({ active }) =>
              `已选中第 ${fileList.findIndex((file) => file.uid === active.id) + 1} 张图片。`,
            onDragOver: ({ over }) =>
              over
                ? `移动至第 ${fileList.findIndex((file) => file.uid === over.id) + 1} 个位置。`
                : '已移出图片区域。',
            onDragEnd: ({ over }) =>
              over ? '图片顺序已更新，首张作为封面。' : '已取消图片排序。',
            onDragCancel: () => '已取消图片排序。',
          },
        }}
      >
        <SortableContext
          items={fileList.map((file) => file.uid)}
          strategy={rectSortingStrategy}
          disabled={disabled}
        >
          <Upload
            accept={POST_IMAGE_ACCEPT}
            multiple
            listType="picture-card"
            maxCount={MAX_IMAGES}
            fileList={fileList}
            disabled={disabled}
            beforeUpload={beforeUpload}
            onChange={({ fileList }) => {
              if (!disabled) onChange(fileList)
            }}
            showUploadList={{ showPreviewIcon: false }}
            itemRender={(originNode, file, files) => (
              <SortablePostImage
                originNode={originNode}
                file={file}
                index={files.findIndex((image) => image.uid === file.uid)}
                disabled={disabled || files.length < 2}
              />
            )}
          >
            {fileList.length < MAX_IMAGES && (
              <div className="flex flex-col items-center gap-2 text-neutral-500">
                <PlusOutlined className="text-xl" />
                <span className="text-xs">添加图片</span>
              </div>
            )}
          </Upload>
        </SortableContext>
      </DndContext>
      <p className="m-0 mt-2 text-xs text-neutral-500">
        可不添加图片直接{action}；最多支持 9 张 JPG、PNG、WebP，原图每张最多 20MB，{action}前自动优化至每张不超过 2MB。
        拖动左上角手柄排序，首张作为封面。
      </p>
    </div>
  )
}

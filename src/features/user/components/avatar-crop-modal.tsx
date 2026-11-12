'use client'

import { App, Modal, Slider } from 'antd'
import Image from 'next/image'
import { useRef, useState, type PointerEvent } from 'react'
import { prepareAvatarImage } from '@/features/auth/lib/avatar'
import { useObjectUrl } from '@/hooks/use-object-url'

type Point = { x: number; y: number }

const CENTER = { x: 0, y: 0 }
const KEYBOARD_MOVES: Record<string, Point> = {
  ArrowLeft: { x: -0.04, y: 0 },
  ArrowRight: { x: 0.04, y: 0 },
  ArrowUp: { x: 0, y: -0.04 },
  ArrowDown: { x: 0, y: 0.04 },
}

function clampOffset(value: number, range: number) {
  return Math.max(-range, Math.min(range, value))
}

export default function AvatarCropModal({
  file,
  onCancel,
  onSave,
}: {
  file: File
  onCancel: () => void
  onSave: (file: File) => Promise<void>
}) {
  const { message } = App.useApp()
  const source = useObjectUrl(file)
  const imageRef = useRef<HTMLImageElement>(null)
  const drag = useRef<{ start: Point; offset: Point; frameWidth: number } | null>(null)
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>()
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Point>(CENTER)
  const [saving, setSaving] = useState(false)

  const width = imageSize?.width ?? 1
  const height = imageSize?.height ?? 1
  const cropSize = Math.min(width, height) / zoom
  // 位移以裁剪框宽度为单位，预览和导出使用同一组坐标。
  const maxX = (width / cropSize - 1) / 2
  const maxY = (height / cropSize - 1) / 2
  const x = clampOffset(offset.x, maxX)
  const y = clampOffset(offset.y, maxY)

  function moveImage(next: Point) {
    setOffset({ x: clampOffset(next.x, maxX), y: clampOffset(next.y, maxY) })
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!imageSize || saving || event.button !== 0 || !event.isPrimary) return

    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      start: { x: event.clientX, y: event.clientY },
      offset: { x, y },
      frameWidth: event.currentTarget.clientWidth,
    }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !event.isPrimary) return

    const { start, offset, frameWidth } = drag.current
    moveImage({
      x: offset.x + (event.clientX - start.x) / frameWidth,
      y: offset.y + (event.clientY - start.y) / frameWidth,
    })
  }

  async function saveCrop() {
    const image = imageRef.current
    if (!image || !imageSize || saving) return

    setSaving(true)
    try {
      const avatar = await prepareAvatarImage(
        image,
        {
          x: (width - cropSize) / 2 - x * cropSize,
          y: (height - cropSize) / 2 - y * cropSize,
          size: cropSize,
        },
        file,
      )
      await onSave(avatar)
    } catch {
      void message.error('无法处理这张图片，请重新选择')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="裁剪头像"
      open
      centered
      width={416}
      okText="保存头像"
      cancelText="取消"
      confirmLoading={saving}
      okButtonProps={{ disabled: !imageSize }}
      cancelButtonProps={{ disabled: saving }}
      closable={{ disabled: saving }}
      keyboard={!saving}
      mask={{ closable: !saving }}
      onOk={saveCrop}
      onCancel={onCancel}
    >
      <div
        role="group"
        aria-label="头像裁剪区域，可用方向键移动图片"
        tabIndex={0}
        className="relative aspect-square w-full touch-none cursor-grab overflow-hidden rounded-xl bg-neutral-100 active:cursor-grabbing"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onKeyDown={(event) => {
          const move = KEYBOARD_MOVES[event.key]
          if (!move || !imageSize || saving) return
          event.preventDefault()
          moveImage({ x: x + move.x, y: y + move.y })
        }}
      >
        {source && (
          <Image
            ref={imageRef}
            src={source}
            alt=""
            width={512}
            height={512}
            unoptimized
            draggable={false}
            className="pointer-events-none absolute max-w-none -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${50 + x * 100}%`,
              top: `${50 + y * 100}%`,
              width: `${(width / cropSize) * 100}%`,
              height: `${(height / cropSize) * 100}%`,
              visibility: imageSize ? 'visible' : 'hidden',
            }}
            onLoad={({ currentTarget }) => {
              setImageSize({
                width: currentTarget.naturalWidth,
                height: currentTarget.naturalHeight,
              })
            }}
            onError={() => {
              void message.error('无法读取这张图片，请重新选择')
              onCancel()
            }}
          />
        )}
      </div>
      <div className="mt-4 flex items-center gap-4">
        <span className="shrink-0 text-sm">缩放</span>
        <Slider
          className="flex-1"
          ariaLabelForHandle="缩放头像图片"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          disabled={!imageSize || saving}
          tooltip={{
            formatter: (value) => value === undefined ? '' : `${Math.round(value * 100)}%`,
          }}
          onChange={setZoom}
        />
      </div>
      <p className="m-0 text-xs text-neutral-500">拖动图片调整裁剪位置</p>
    </Modal>
  )
}

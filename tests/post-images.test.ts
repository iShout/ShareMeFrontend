import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  POST_IMAGE_LIMITS,
  preparePostImage,
  preparePostImages,
  validatePostImageSource,
} from '../src/features/post/lib/prepare-post-images'

test('rejects empty and oversized originals before decoding', () => {
  assert.throws(() => validatePostImageSource(new File([], 'empty.jpg')), /不能为空/)
  const large = new File([new Uint8Array(POST_IMAGE_LIMITS.maxInputBytes + 1)], 'large.jpg', {
    type: 'image/jpeg',
  })
  assert.throws(() => validatePostImageSource(large), /20MB/)
})

test('rejects unsupported formats instead of uploading them to the JPEG/PNG backend', () => {
  for (const type of ['image/gif', 'image/heic', 'image/svg+xml']) {
    assert.throws(() => validatePostImageSource(new File(['bytes'], 'image', { type })), /请选择/)
  }
})

test('checks actual image bytes even if the filename and MIME type claim JPEG', async () => {
  const image = new File(['not an image'], 'fake.jpg', { type: 'image/jpeg' })
  await assert.rejects(preparePostImage(image), /图片内容无效/)
})

test('batch preparation identifies the invalid image before any publishing request', async () => {
  await assert.rejects(preparePostImages([new File(['bad'], 'broken.png', {
    type: 'image/png',
  })]), /broken\.png：图片内容无效/)
})

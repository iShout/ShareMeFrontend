import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import axios, { AxiosError, AxiosHeaders } from 'axios'
import { AIMessage, ToolMessage } from '@langchain/core/messages'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { postSearch } from '../src/agent/tools/post-search'
import { serverRequest, withServerAuthorization } from '../src/lib/http/server'

const originalAdapter = axios.defaults.adapter

afterEach(() => {
  axios.defaults.adapter = originalAdapter
})

// 使用实际 ToolNode，覆盖图执行时的异步凭证传递。
async function searchThroughToolNode(query: string) {
  const node = new ToolNode([postSearch])
  const result = await node.invoke({
    messages: [new AIMessage({
      content: '',
      tool_calls: [{ id: 'search-call', name: 'search_posts', args: { query } }],
    })],
  })
  const message = result.messages[0]
  assert.ok(ToolMessage.isInstance(message))
  return message
}

test('parallel Agent tool executions retain their own credentials and restore the outer context', async () => {
  const credentials = new Map<string, unknown>()
  axios.defaults.adapter = async (config) => {
    await Promise.resolve()
    const { query } = JSON.parse(config.data)
    credentials.set(query, config.headers.get('Authorization'))
    return {
      config, status: 200, statusText: 'OK', headers: new AxiosHeaders(),
      data: { sources: [{ postId: '247', title: '路线分享', content: '原文', excerpt: '摘录' }] },
    }
  }

  const [first, second] = await Promise.all([
    withServerAuthorization('Bearer first-user', () => searchThroughToolNode('第一位用户')),
    withServerAuthorization('Bearer second-user', () => searchThroughToolNode('第二位用户')),
  ])
  await searchThroughToolNode('公开访问')

  assert.equal(credentials.get('第一位用户'), 'Bearer first-user')
  assert.equal(credentials.get('第二位用户'), 'Bearer second-user')
  assert.equal(credentials.get('公开访问'), undefined)
  for (const message of [first, second]) {
    assert.equal(message.status, 'success')
    assert.equal(JSON.parse(message.text).sources[0].href, '/post/247')
  }
})

test('an empty successful search and a failed search remain distinguishable to the model', async () => {
  axios.defaults.adapter = async (config) => ({
    config, status: 200, statusText: 'OK', headers: new AxiosHeaders(),
    data: { sources: [] },
  })
  const empty = await searchThroughToolNode('没有匹配内容')
  assert.equal(empty.status, 'success')
  assert.deepEqual(JSON.parse(empty.text), { sources: [] })

  axios.defaults.adapter = async (config) => {
    throw new AxiosError('unavailable', 'ERR_BAD_RESPONSE', config, undefined, {
      config, status: 503, statusText: 'Unavailable', headers: new AxiosHeaders(),
      data: { message: '帖子搜索暂时不可用' },
    })
  }
  const failed = await searchThroughToolNode('搜索失败')
  assert.equal(failed.status, 'error')
  assert.match(failed.text, /帖子搜索暂时不可用/)
})

test('cancelled server requests stop before the HTTP adapter executes', async () => {
  axios.defaults.adapter = async () => {
    assert.fail('An aborted request must not reach the backend')
  }
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    withServerAuthorization('Bearer current-user', () => serverRequest(
      '/posts/search/semantic',
      { query: '站内经验' },
      { method: 'POST', signal: controller.signal },
    )),
    axios.isCancel,
  )
})

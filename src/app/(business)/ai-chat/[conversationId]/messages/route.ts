import { z } from 'zod'
import { getHistoryById, runAgent } from '@/agent/run'
import { withServerAuthorization } from '@/lib/http/server'
import type { AgentStreamEvent } from '@/types/aiChat'

const javaApiOrigin = (process.env.JAVA_API_ORIGIN ?? 'http://127.0.0.1:8080').replace(/\/+$/, '')
const messageRequest = z.object({ query: z.string().trim().min(1) })
const currentUser = z.object({ id: z.number().int().positive() })
const activeThreads = new Set<string>()

async function resolveThreadId(
  request: Request,
  conversationId: string,
  authorization: string,
) {
  const id = conversationId.trim()
  if (!id) return new Response(null, { status: 400 })

  try {
    const response = await fetch(`${javaApiOrigin}/auth/me`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    })
    if (response.status === 401 || response.status === 403) {
      return new Response(null, { status: response.status })
    }
    if (!response.ok) return new Response(null, { status: 502 })

    const { id: userId } = currentUser.parse(await response.json())
    return `${userId}:${id}`
  } catch {
    return new Response(null, { status: 502 })
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return new Response(null, { status: 401 })

  const { conversationId } = await params
  const threadId = await resolveThreadId(request, conversationId, authorization)
  if (threadId instanceof Response) return threadId

  try {
    const history = await getHistoryById(threadId)
    return Response.json(history, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('读取 AI 对话历史失败', error)
    return new Response(null, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return new Response(null, { status: 401 })

  const { conversationId } = await params
  const body = messageRequest.safeParse(await request.json().catch(() => null))
  if (!body.success) return new Response(null, { status: 400 })

  const threadId = await resolveThreadId(request, conversationId, authorization)
  if (threadId instanceof Response) return threadId

  // 同一会话一次只生成一轮。
  if (activeThreads.has(threadId)) return new Response(null, { status: 409 })
  activeThreads.add(threadId)

  const abortController = new AbortController()
  const signal = AbortSignal.any([request.signal, abortController.signal])
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // NDJSON 每行一个事件，浏览器读到完整一行就能解析。
      function send(event: AgentStreamEvent) {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
      }

      try {
        let hasText = false
        // 将本轮工具请求绑定到当前用户，异步执行期间凭证按请求隔离。
        const { title, sources } = await withServerAuthorization(
          authorization,
          () => runAgent(body.data.query, threadId, {
            signal,
            onDelta(text) {
              hasText ||= Boolean(text.trim())
              send({ type: 'delta', text })
            },
          }),
        )

        if (hasText && title) {
          try {
            const response = await fetch(`${javaApiOrigin}/aiChat/updateTitle`, {
              method: 'PUT',
              headers: { Authorization: authorization, 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: conversationId.trim(), title }),
              redirect: 'error',
              signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
            })
            if (!response.ok) throw new Error(`更新会话标题失败（${response.status}）`)
            signal.throwIfAborted()
            send({ type: 'title', title })
          } catch (error) {
            if (!signal.aborted) console.warn('保存生成的会话标题失败', error)
          }
        }

        signal.throwIfAborted()
        send(hasText ? { type: 'done', sources } : { type: 'error' })
      } catch (error) {
        if (!signal.aborted) {
          console.error('AI 对话生成失败', error)
          send({ type: 'error' })
        }
      } finally {
        activeThreads.delete(threadId)
        if (!abortController.signal.aborted) controller.close()
      }
    },
    cancel() {
      abortController.abort()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}

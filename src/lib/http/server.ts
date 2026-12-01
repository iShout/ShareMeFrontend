import { AsyncLocalStorage } from 'node:async_hooks'
import axios, { AxiosHeaders } from 'axios'
import { HttpError, normalizeHttpError } from './error'
import type { HttpMethod } from './request'

export type ServerRequestOptions = {
  method?: HttpMethod
  headers?: Record<string, string>
  params?: Record<string, unknown>
  timeout?: number
  signal?: AbortSignal
}

const authorizationContext = new AsyncLocalStorage<string | undefined>()

/** 在单次任务中绑定完整的 Bearer 凭证，后续异步请求自动读取各自的值。 */
export function withServerAuthorization<T>(
  authorization: string | null | undefined,
  callback: () => T,
): T {
  return authorizationContext.run(authorization ?? undefined, callback)
}

export async function serverRequest<T = unknown>(
  path: string,
  payload?: unknown,
  options: ServerRequestOptions = {},
): Promise<T> {
  if (typeof window !== 'undefined') {
    throw new HttpError('serverRequest 只能在服务端调用')
  }

  const origin = process.env.JAVA_API_ORIGIN ?? 'http://127.0.0.1:8080'

  const target = new URL(path, origin)

  // 携带当前用户凭证的请求限定在配置的 Java 服务。
  if (!path.startsWith('/') || target.origin !== new URL(origin).origin) {
    throw new HttpError('Java API 地址必须是同一服务下以 / 开头的路径')
  }

  const {
    method = 'GET',
    headers: requestHeaders,
    params,
    timeout = 15_000,
    signal,
  } = options

  const headers = new AxiosHeaders({
    Accept: 'application/json',
    ...requestHeaders,
  })

  // 凭证按任务上下文读取，避免并发用户覆盖彼此的请求头。
  const authorization = authorizationContext.getStore()
  if (authorization) {
    headers.set('Authorization', authorization)
  }

  try {
    const response = await axios.request<T>({
      url: target.href,
      method,
      headers,

      params: method === 'GET' || method === 'HEAD' ? payload : params,

      data: method === 'GET' || method === 'HEAD' ? undefined : payload,

      timeout,
      signal,
      maxRedirects: 0,
    })

    return response.data
  } catch (error) {
    if (axios.isCancel(error)) throw error
    throw await normalizeHttpError(error)
  }
}

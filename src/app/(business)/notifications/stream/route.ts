const streamUrl = new URL('/notifications/stream', process.env.JAVA_API_ORIGIN ?? 'http://127.0.0.1:8080')

export async function GET(request: Request) {
  const authorization = request.headers.get('Authorization')
  if (!authorization) return new Response(null, { status: 401 })

  try {
    const upstream = await fetch(streamUrl, {
      headers: { Authorization: authorization, Accept: 'text/event-stream' },
      cache: 'no-store',
      redirect: 'error',
      signal: request.signal,
    })

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream',
        'Cache-Control': 'no-store, no-transform',
        'X-Accel-Buffering': 'no',
      },
    })
  } catch {
    return new Response(null, { status: 502 })
  }
}

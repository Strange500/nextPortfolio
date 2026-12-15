import { readPublicForm, trackedPath } from '@/lib/portfolio-request'
import { recordTraffic } from '@/lib/portfolio-store'

export async function POST(request: Request) {
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') {
    return new Response(null, { status: 204 })
  }
  const data = await readPublicForm(request)
  if (!data) return new Response(null, { status: 400 })
  const path = trackedPath(data.path)
  const event = data.event
  if (!path || (event !== 'view' && event !== 'read') ||
      (event === 'read' && !/^\/(fr|en)\/blog\//.test(path))) {
    return new Response(null, { status: 400 })
  }
  const source = typeof data.source === 'string' &&
    /^(?=.{1,120}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(data.source)
    ? data.source.toLowerCase()
    : data.source === 'internal' ? 'internal' : 'direct'

  try {
    recordTraffic(path, event, source)
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 503 })
  }
}

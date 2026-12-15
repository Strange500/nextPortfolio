import { adminSecret } from '@/lib/portfolio-admin'
import { articlePath, readPublicForm } from '@/lib/portfolio-request'
import { publicComments, submitComment } from '@/lib/portfolio-store'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ lang: string; slug: string }> }

export async function GET(_request: Request, { params }: Context) {
  const { lang, slug } = await params
  const path = articlePath(lang, slug)
  if (!path || !adminSecret()) return new Response(null, { status: 404 })
  try {
    const comments = publicComments(path)
    return comments
      ? Response.json(comments, { headers: { 'Cache-Control': 'no-store' } })
      : new Response(null, { status: 404 })
  } catch {
    return new Response(null, { status: 503 })
  }
}

export async function POST(request: Request, { params }: Context) {
  const { lang, slug } = await params
  const path = articlePath(lang, slug)
  if (!path || !adminSecret()) return new Response(null, { status: 404 })
  const data = await readPublicForm(request)
  const author = typeof data?.author === 'string' ? data.author.trim() : ''
  const body = typeof data?.body === 'string' ? data.body.trim() : ''
  if (!author || author.length > 40 || !body || body.length > 2000 || data?.website !== '') {
    return new Response(null, { status: 400 })
  }
  try {
    const saved = submitComment(path, author, body)
    return new Response(null, { status: saved ? 202 : 429 })
  } catch {
    return new Response(null, { status: 503 })
  }
}

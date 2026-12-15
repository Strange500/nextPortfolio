import { getAllPostSlugs } from './blog'

export function articlePath(lang: string, slug: string) {
  if ((lang === 'fr' || lang === 'en') && getAllPostSlugs(lang).includes(slug)) {
    return `/${lang}/blog/${slug}`
  }
  return null
}

export function trackedPath(value: unknown) {
  if (typeof value !== 'string') return null
  if (/^\/(fr|en)(\/blog)?$/.test(value)) return value
  const match = /^\/(fr|en)\/blog\/([a-z0-9-]+)$/.exec(value)
  return match ? articlePath(match[1], match[2]) : null
}

export async function readPublicForm(request: Request) {
  const site = request.headers.get('sec-fetch-site')
  if ((site && site !== 'same-origin') ||
      request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      !request.body) return null
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let body = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 16_384) {
        await reader.cancel()
        return null
      }
      body += decoder.decode(value, { stream: true })
    }
    const data: unknown = JSON.parse(body + decoder.decode())
    return data && typeof data === 'object' && !Array.isArray(data)
      ? data as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

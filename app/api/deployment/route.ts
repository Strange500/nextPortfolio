import { getDeployment } from '@/lib/portfolio-store'

export const dynamic = 'force-dynamic'

export function GET() {
  try {
    return Response.json(getDeployment(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return new Response(null, { status: 503 })
  }
}

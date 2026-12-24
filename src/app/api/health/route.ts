import { getDb } from '../../../lib/db/index.ts'

export const dynamic = 'force-dynamic'

export function GET() {
  try {
    getDb().prepare('SELECT 1').get()
    return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error(error)
    return Response.json({ status: 'error' }, { status: 503 })
  }
}

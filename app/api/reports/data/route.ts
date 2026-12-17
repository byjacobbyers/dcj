import type { NextRequest } from 'next/server'
import { addDays, isIsoMonth, localDate, monthPeriod } from '@/lib/reports/period'
import { fetchSigninMonths, fetchSignins } from '@/lib/reports/queries'
import { isStudioMember } from '@/lib/reports/studio-auth'
import { summarizeJams, summarizePeriod } from '@/lib/reports/summarize'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Data for the Studio "Reports" tool. Studio members only — see studio-auth.
 *
 * ?view=months          → { months: ["2026-12", ...] } newest first
 * ?view=month&month=…   → totals + previous-month totals + that month's jams
 * ?view=jams            → the most recent jams (last ~6 months), newest first
 */
export async function GET(request: NextRequest) {
  const header = request.headers.get('authorization')
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null
  if (!(await isStudioMember(token))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const view = request.nextUrl.searchParams.get('view')
  try {
    if (view === 'months') {
      return Response.json({ months: await fetchSigninMonths() })
    }

    if (view === 'month') {
      const monthParam = request.nextUrl.searchParams.get('month')
      if (!isIsoMonth(monthParam)) {
        return Response.json({ error: 'month must be YYYY-MM' }, { status: 400 })
      }
      const { month, previous } = monthPeriod(monthParam)
      const [rows, previousRows] = await Promise.all([
        fetchSignins(month),
        fetchSignins(previous),
      ])
      return Response.json({
        period: month,
        totals: summarizePeriod(rows, month),
        previousTotals: summarizePeriod(previousRows, previous),
        jams: summarizeJams(rows).reverse(),
      })
    }

    if (view === 'jams') {
      const today = localDate(new Date())
      const period = { start: addDays(today, -180), end: addDays(today, 1) }
      const jams = summarizeJams(await fetchSignins(period)).reverse().slice(0, 12)
      return Response.json({ jams })
    }

    return Response.json({ error: 'Unknown view' }, { status: 400 })
  } catch (error) {
    console.error('[api/reports/data] query failed:', error)
    return Response.json({ error: 'Report query failed' }, { status: 500 })
  }
}

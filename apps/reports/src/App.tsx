import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { SanityApp, useAuthToken } from '@sanity/sdk-react'

/**
 * Jam Reports — a Sanity Dashboard app. Shows the same monthly statements and
 * per-jam rosters as the emailed reports, served by the site's
 * /api/reports/data endpoint (Studio/Dashboard members only; the endpoint
 * verifies this user's token against the project before answering).
 */

const API_ORIGIN = process.env.SANITY_APP_API_ORIGIN || 'https://www.denvercontactjam.com'
const PROJECT_ID = '4mychwgu'
const DATASET = 'production'

type ReportMethod = 'cash' | 'card' | 'work_trade' | 'none'
const METHODS: Array<{ key: ReportMethod; label: string }> = [
  { key: 'cash', label: 'Cash' },
  { key: 'card', label: 'Card / Venmo' },
  { key: 'work_trade', label: 'Work Trade' },
  { key: 'none', label: 'Not recorded' },
]

type MethodTotals = Record<ReportMethod, { checkins: number; pledged: number }>

type JamSummary = {
  date: string
  attendance: number
  firstTimers: string[]
  pledged: number
  byMethod: MethodTotals
  roster: Array<{ name: string; method: ReportMethod; amount: number | null; firstTime: boolean }>
}

type PeriodTotals = {
  jams: number
  checkins: number
  uniquePeople: number
  newPeople: number
  regulars: number
  pledged: number
  avgPledge: number | null
  byMethod: MethodTotals
}

type MonthData = {
  period: { start: string; end: string }
  totals: PeriodTotals
  previousTotals: PeriodTotals
  jams: JamSummary[]
}

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const num = (n: number) => n.toLocaleString('en-US')
const fmt = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', ...opts }).format(
    new Date(`${date}T12:00:00Z`)
  )
const jamDateLabel = (d: string) =>
  fmt(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const monthLabel = (m: string) => fmt(`${m}-01`, { month: 'long', year: 'numeric' })

function changeLabel(current: number, previous: number | null | undefined): string {
  if (previous == null || previous === 0) return ''
  const pct = Math.round(((current - previous) / previous) * 100)
  if (pct === 0) return 'no change vs previous month'
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct)}% vs previous month`
}

/* ---------------------------------------------------------------- styles */

const ui = {
  page: {
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
    color: '#1c2430',
    background: '#f6f7f9',
    minHeight: '100vh',
    padding: 24,
    boxSizing: 'border-box',
  },
  shell: { maxWidth: 920, margin: '0 auto', display: 'grid', gap: 16 },
  card: {
    background: '#ffffff',
    border: '1px solid #e3e7ec',
    borderRadius: 8,
    padding: 16,
  },
  muted: { color: '#6a7482', fontSize: 13 },
  h1: { fontSize: 20, fontWeight: 700, margin: 0 },
  statValue: { fontSize: 24, fontWeight: 700 },
  row: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' },
  tabs: { display: 'flex', gap: 8 },
  badge: {
    background: '#e7f6ec',
    color: '#1f7a3d',
    borderRadius: 999,
    padding: '1px 8px',
    fontSize: 12,
    whiteSpace: 'nowrap',
  },
} satisfies Record<string, CSSProperties>

function button(active: boolean): CSSProperties {
  return {
    font: 'inherit',
    fontSize: 14,
    padding: '6px 12px',
    borderRadius: 6,
    border: '1px solid #cfd6de',
    background: active ? '#1c2430' : '#ffffff',
    color: active ? '#ffffff' : '#1c2430',
    cursor: 'pointer',
  }
}

function Stat({ label, value, change }: { label: string; value: string; change?: string }) {
  return (
    <div style={ui.card}>
      <div style={ui.muted}>{label}</div>
      <div style={ui.statValue}>{value}</div>
      <div style={{ ...ui.muted, fontSize: 12, minHeight: 16 }}>{change || ''}</div>
    </div>
  )
}

function JamCard({ jam, defaultOpen }: { jam: JamSummary; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div style={ui.card}>
      <div style={{ ...ui.row, alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 600 }}>{jamDateLabel(jam.date)}</div>
          <div style={ui.muted}>
            {num(jam.attendance)} attendees · {money(jam.pledged)} pledged
            {jam.firstTimers.length > 0 ? ` · ${num(jam.firstTimers.length)} first-time` : ''}
          </div>
        </div>
        <button type="button" style={button(false)} onClick={() => setOpen((v) => !v)}>
          {open ? 'Hide roster' : 'Roster'}
        </button>
      </div>
      {open ? (
        <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
          {jam.roster.map((entry, i) => (
            <div key={`${entry.name}-${i}`} style={ui.row}>
              <span style={{ fontSize: 14 }}>
                {entry.name || 'Unnamed'}{' '}
                {entry.firstTime ? <span style={ui.badge}>first time</span> : null}
              </span>
              <span style={ui.muted}>
                {METHODS.find((m) => m.key === entry.method)?.label}
                {entry.amount != null ? ` · ${money(entry.amount)}` : ''}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Reports() {
  const token = useAuthToken()
  const [tab, setTab] = useState<'monthly' | 'jams'>('monthly')
  const [months, setMonths] = useState<string[] | null>(null)
  const [month, setMonth] = useState<string | null>(null)
  const [monthData, setMonthData] = useState<MonthData | null>(null)
  const [jams, setJams] = useState<JamSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const apiGet = useCallback(
    async <T,>(params: string): Promise<T> => {
      const res = await fetch(`${API_ORIGIN}/api/reports/data?${params}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      })
      if (!res.ok) {
        if (res.status === 401) throw new Error('Not authorized for this project.')
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error || `Request failed (${res.status})`)
      }
      return res.json() as Promise<T>
    },
    [token]
  )

  useEffect(() => {
    if (!token) return
    let stale = false
    apiGet<{ months: string[] }>('view=months')
      .then(({ months: list }) => {
        if (stale) return
        setMonths(list)
        setMonth(list[0] ?? null)
      })
      .catch((e: Error) => {
        if (!stale) setError(e.message)
      })
    return () => {
      stale = true
    }
  }, [apiGet, token])

  useEffect(() => {
    if (!month || !token) return
    let stale = false
    apiGet<MonthData>(`view=month&month=${month}`)
      .then((data) => {
        if (stale) return
        setMonthData(data)
        setError(null)
      })
      .catch((e: Error) => {
        if (!stale) setError(e.message)
      })
    return () => {
      stale = true
    }
  }, [apiGet, month, token])

  const loadJams = useCallback(() => {
    setTab('jams')
    if (jams) return
    apiGet<{ jams: JamSummary[] }>('view=jams')
      .then(({ jams: list }) => {
        setJams(list)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [apiGet, jams])

  const totals = monthData?.totals
  const monthReady = Boolean(month && monthData?.period.start.startsWith(month))
  const monthlyLoading = !error && (months === null || (month !== null && !monthReady))

  return (
    <div style={ui.page}>
      <div style={ui.shell}>
        <div style={{ ...ui.row, alignItems: 'center' }}>
          <h1 style={ui.h1}>Jam reports</h1>
          <div style={ui.tabs}>
            <button type="button" style={button(tab === 'monthly')} onClick={() => setTab('monthly')}>
              Monthly
            </button>
            <button type="button" style={button(tab === 'jams')} onClick={loadJams}>
              Recent jams
            </button>
          </div>
        </div>

        {error ? (
          <div style={{ ...ui.card, borderColor: '#e5484d', color: '#b3261e' }}>{error}</div>
        ) : null}

        {tab === 'monthly' ? (
          <>
            {months && months.length > 0 ? (
              <select
                value={month ?? ''}
                onChange={(e) => setMonth(e.currentTarget.value)}
                style={{ ...button(false), width: 240 }}
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {monthLabel(m)}
                  </option>
                ))}
              </select>
            ) : null}

            {months && months.length === 0 ? (
              <div style={ui.muted}>No sign-ins recorded yet.</div>
            ) : monthlyLoading ? (
              <div style={{ ...ui.muted, padding: 24, textAlign: 'center' }}>Loading…</div>
            ) : totals && monthData ? (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: 12,
                  }}
                >
                  <Stat
                    label="Pledged"
                    value={money(totals.pledged)}
                    change={changeLabel(totals.pledged, monthData.previousTotals.pledged)}
                  />
                  <Stat
                    label="Check-ins"
                    value={num(totals.checkins)}
                    change={changeLabel(totals.checkins, monthData.previousTotals.checkins)}
                  />
                  <Stat label="Unique people" value={num(totals.uniquePeople)} />
                  <Stat label="First-timers" value={num(totals.newPeople)} />
                  <Stat label="Regulars (2+ jams)" value={num(totals.regulars)} />
                  <Stat
                    label="Avg pledge"
                    value={totals.avgPledge == null ? '–' : money(totals.avgPledge)}
                  />
                </div>
                <div style={ui.card}>
                  <div style={{ fontWeight: 600, marginBottom: 8 }}>By payment method</div>
                  <div style={{ display: 'grid', gap: 6 }}>
                    {METHODS.map(({ key, label }) => (
                      <div key={key} style={ui.row}>
                        <span style={{ fontSize: 14 }}>{label}</span>
                        <span style={ui.muted}>
                          {num(totals.byMethod[key].checkins)} check-ins ·{' '}
                          {money(totals.byMethod[key].pledged)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ fontWeight: 600 }}>Jams this month</div>
                {monthData.jams.map((jam, i) => (
                  <JamCard key={jam.date} jam={jam} defaultOpen={i === 0} />
                ))}
              </>
            ) : null}
          </>
        ) : (
          <>
            {!error && jams === null ? (
              <div style={{ ...ui.muted, padding: 24, textAlign: 'center' }}>Loading…</div>
            ) : jams && jams.length === 0 ? (
              <div style={ui.muted}>No jams in the last six months.</div>
            ) : (
              (jams ?? []).map((jam, i) => <JamCard key={jam.date} jam={jam} defaultOpen={i === 0} />)
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Fallback({ children }: { children: ReactNode }) {
  return (
    <div style={{ ...ui.page, display: 'grid', placeItems: 'center' }}>
      <div style={ui.muted}>{children}</div>
    </div>
  )
}

export default function App() {
  return (
    <SanityApp
      config={[{ projectId: PROJECT_ID, dataset: DATASET }]}
      fallback={<Fallback>Loading…</Fallback>}
    >
      <Reports />
    </SanityApp>
  )
}

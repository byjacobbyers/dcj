'use client'

import { useCallback, useEffect, useState } from 'react'
import { BarChartIcon } from '@sanity/icons/BarChart'
import { Badge, Box, Button, Card, Flex, Grid, Select, Spinner, Stack, Text } from '@sanity/ui'
import type { Tool } from 'sanity'
import {
  REPORT_METHODS,
  percentChange,
  type JamSummary,
  type PeriodTotals,
} from '../../lib/reports/summarize'
import {
  formatChange,
  formatJamDate,
  formatMoney,
  formatMonth,
  formatNumber,
} from '../../lib/reports/format'
import { projectId } from '../env'

const METHOD_LABEL = Object.fromEntries(REPORT_METHODS.map((m) => [m.key, m.label]))

type MonthData = {
  period: { start: string; end: string }
  totals: PeriodTotals
  previousTotals: PeriodTotals
  jams: JamSummary[]
}

/** The embedded Studio stores its auth token per project in localStorage. */
function getStudioToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(`__studio_auth_token_${projectId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { token?: string } | null
    return parsed?.token || null
  } catch {
    return null
  }
}

async function apiGet<T>(params: string): Promise<T> {
  const token = getStudioToken()
  const res = await fetch(`/api/reports/data?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    if (res.status === 401) {
      throw new Error('Not authorized — sign out of the Studio and back in, then retry.')
    }
    throw new Error(body?.error || `Request failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

function Stat({ label, value, change }: { label: string; value: string; change?: string }) {
  return (
    <Card padding={3} radius={2} border>
      <Stack space={3}>
        <Text size={1} muted>
          {label}
        </Text>
        <Text size={4} weight="semibold">
          {value}
        </Text>
        <Text size={1} muted>
          {change || '\u00A0'}
        </Text>
      </Stack>
    </Card>
  )
}

function vs(current: number, previous: number | null | undefined): string {
  const change = formatChange(percentChange(current, previous))
  return change ? `${change} vs previous month` : ''
}

function MethodBreakdown({ totals }: { totals: PeriodTotals }) {
  return (
    <Card padding={3} radius={2} border>
      <Stack space={3}>
        <Text size={1} weight="semibold">
          By payment method
        </Text>
        {REPORT_METHODS.map(({ key, label }) => (
          <Flex key={key} justify="space-between" gap={3}>
            <Text size={1}>{label}</Text>
            <Text size={1} muted>
              {formatNumber(totals.byMethod[key].checkins)} check-ins ·{' '}
              {formatMoney(totals.byMethod[key].pledged)}
            </Text>
          </Flex>
        ))}
      </Stack>
    </Card>
  )
}

function JamCard({ jam, defaultOpen }: { jam: JamSummary; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Card padding={3} radius={2} border>
      <Stack space={3}>
        <Flex align="center" justify="space-between" gap={3}>
          <Stack space={2}>
            <Text weight="semibold">{formatJamDate(jam.date)}</Text>
            <Text size={1} muted>
              {formatNumber(jam.attendance)} attendees · {formatMoney(jam.pledged)} pledged
              {jam.firstTimers.length > 0
                ? ` · ${formatNumber(jam.firstTimers.length)} first-time`
                : ''}
            </Text>
          </Stack>
          <Button
            mode="ghost"
            text={open ? 'Hide roster' : 'Roster'}
            onClick={() => setOpen((v) => !v)}
          />
        </Flex>
        {open ? (
          <Stack space={2}>
            {jam.roster.map((entry, i) => (
              <Flex key={`${entry.name}-${i}`} align="center" justify="space-between" gap={3}>
                <Flex align="center" gap={2}>
                  <Text size={1}>{entry.name || 'Unnamed'}</Text>
                  {entry.firstTime ? <Badge tone="positive">first time</Badge> : null}
                </Flex>
                <Text size={1} muted>
                  {METHOD_LABEL[entry.method]}
                  {entry.amount != null ? ` · ${formatMoney(entry.amount)}` : ''}
                </Text>
              </Flex>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Card>
  )
}

function ReportsToolComponent() {
  const [tab, setTab] = useState<'monthly' | 'jams'>('monthly')
  const [months, setMonths] = useState<string[] | null>(null)
  const [month, setMonth] = useState<string | null>(null)
  const [monthData, setMonthData] = useState<MonthData | null>(null)
  const [jams, setJams] = useState<JamSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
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
  }, [])

  useEffect(() => {
    if (!month) return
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
  }, [month])

  const loadJams = useCallback(() => {
    setTab('jams')
    if (jams) return
    apiGet<{ jams: JamSummary[] }>('view=jams')
      .then(({ jams: list }) => {
        setJams(list)
        setError(null)
      })
      .catch((e: Error) => setError(e.message))
  }, [jams])

  const totals = monthData?.totals
  // Loading states derive from the data on hand, so effects never set state
  // synchronously: a month is loading until its own data has arrived.
  const monthReady = Boolean(month && monthData?.period.start.startsWith(month))
  const monthlyLoading = !error && (months === null || (month !== null && !monthReady))
  const jamsLoading = !error && jams === null

  return (
    <Box padding={4}>
      <Stack space={4} style={{ maxWidth: 920, margin: '0 auto' }}>
        <Flex align="center" justify="space-between" gap={3}>
          <Text size={3} weight="semibold">
            Jam reports
          </Text>
          <Flex gap={2}>
            <Button
              mode={tab === 'monthly' ? 'default' : 'ghost'}
              text="Monthly"
              onClick={() => setTab('monthly')}
            />
            <Button mode={tab === 'jams' ? 'default' : 'ghost'} text="Recent jams" onClick={loadJams} />
          </Flex>
        </Flex>

        {error ? (
          <Card padding={3} radius={2} tone="critical" border>
            <Text size={1}>{error}</Text>
          </Card>
        ) : null}

        {tab === 'monthly' ? (
          <Stack space={4}>
            {months && months.length > 0 ? (
              <Box style={{ maxWidth: 240 }}>
                <Select value={month ?? ''} onChange={(e) => setMonth(e.currentTarget.value)}>
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {formatMonth(`${m}-01`)}
                    </option>
                  ))}
                </Select>
              </Box>
            ) : null}

            {months && months.length === 0 ? (
              <Text muted>No sign-ins recorded yet.</Text>
            ) : monthlyLoading ? (
              <Flex justify="center" padding={5}>
                <Spinner muted />
              </Flex>
            ) : totals && monthData ? (
              <Stack space={4}>
                <Grid columns={[2, 2, 3]} gap={3}>
                  <Stat
                    label="Pledged"
                    value={formatMoney(totals.pledged)}
                    change={vs(totals.pledged, monthData.previousTotals.pledged)}
                  />
                  <Stat
                    label="Check-ins"
                    value={formatNumber(totals.checkins)}
                    change={vs(totals.checkins, monthData.previousTotals.checkins)}
                  />
                  <Stat label="Unique people" value={formatNumber(totals.uniquePeople)} />
                  <Stat label="First-timers" value={formatNumber(totals.newPeople)} />
                  <Stat label="Regulars (2+ jams)" value={formatNumber(totals.regulars)} />
                  <Stat
                    label="Avg pledge"
                    value={totals.avgPledge == null ? '–' : formatMoney(totals.avgPledge)}
                  />
                </Grid>
                <MethodBreakdown totals={totals} />
                <Stack space={3}>
                  <Text size={1} weight="semibold">
                    Jams this month
                  </Text>
                  {monthData.jams.map((jam, i) => (
                    <JamCard key={jam.date} jam={jam} defaultOpen={i === 0} />
                  ))}
                </Stack>
              </Stack>
            ) : null}
          </Stack>
        ) : (
          <Stack space={3}>
            {jamsLoading ? (
              <Flex justify="center" padding={5}>
                <Spinner muted />
              </Flex>
            ) : jams && jams.length > 0 ? (
              jams.map((jam, i) => <JamCard key={jam.date} jam={jam} defaultOpen={i === 0} />)
            ) : jams ? (
              <Text muted>No jams in the last six months.</Text>
            ) : null}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

export const reportsTool = (): Tool => ({
  name: 'reports',
  title: 'Reports',
  icon: BarChartIcon,
  component: ReportsToolComponent,
})

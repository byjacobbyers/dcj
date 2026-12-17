import { describe, expect, it } from 'vitest'
import { isIsoMonth, monthPeriod } from './period'

describe('isIsoMonth', () => {
  it('accepts YYYY-MM', () => {
    expect(isIsoMonth('2026-12')).toBe(true)
    expect(isIsoMonth('2026-01')).toBe(true)
  })

  it('rejects other shapes and impossible months', () => {
    expect(isIsoMonth('2026-13')).toBe(false)
    expect(isIsoMonth('2026-00')).toBe(false)
    expect(isIsoMonth('2026-1')).toBe(false)
    expect(isIsoMonth('2026-12-01')).toBe(false)
    expect(isIsoMonth(null)).toBe(false)
  })
})

describe('monthPeriod', () => {
  it('covers the calendar month, end exclusive', () => {
    expect(monthPeriod('2026-11')).toEqual({
      month: { start: '2026-11-01', end: '2026-12-01' },
      previous: { start: '2026-10-01', end: '2026-11-01' },
    })
  })

  it('crosses year boundaries both ways', () => {
    expect(monthPeriod('2026-12').month).toEqual({ start: '2026-12-01', end: '2027-01-01' })
    expect(monthPeriod('2026-01')).toEqual({
      month: { start: '2026-01-01', end: '2026-02-01' },
      previous: { start: '2025-12-01', end: '2026-01-01' },
    })
  })
})

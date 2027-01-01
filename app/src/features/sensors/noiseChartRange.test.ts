import { describe, expect, it } from 'vitest'
import {
  initialNoiseChartRangeState,
  isNoiseRangeAllowedForGranularity,
  isNoiseRangeLongerThanTwoWeeks,
  noiseChartRangeReducer,
} from './noiseChartRange.ts'

describe('isNoiseRangeAllowedForGranularity', () => {
  it('rejects long ranges for raw measurements', () => {
    expect(isNoiseRangeAllowedForGranularity(
      { start: '2026-09-01', end: '2026-09-16' },
      'raw',
    )).toBe(false)
  })

  it('allows long ranges for hourly measurements', () => {
    expect(isNoiseRangeAllowedForGranularity(
      { start: '2026-09-01', end: '2026-09-16' },
      'hourly',
    )).toBe(true)
  })
})

describe('isNoiseRangeLongerThanTwoWeeks', () => {
  it('allows a range shorter than two weeks', () => {
    expect(isNoiseRangeLongerThanTwoWeeks({ start: '2026-09-01', end: '2026-09-14' })).toBe(false)
  })

  it('allows a range of exactly two weeks', () => {
    expect(isNoiseRangeLongerThanTwoWeeks({ start: '2026-09-01', end: '2026-09-15' })).toBe(false)
  })

  it('rejects a range longer than two weeks', () => {
    expect(isNoiseRangeLongerThanTwoWeeks({ start: '2026-09-01', end: '2026-09-16' })).toBe(true)
  })
})

describe('noiseChartRangeReducer', () => {
  it('keeps selected dates separate until loading applies the complete range', () => {
    const selectedStart = noiseChartRangeReducer(initialNoiseChartRangeState, {
      type: 'select-start',
      value: '2026-09-01',
    })
    const selectedRange = noiseChartRangeReducer(selectedStart, {
      type: 'select-end',
      value: '2026-09-03',
    })

    expect(selectedRange.applied).toEqual({ start: '', end: '' })

    expect(noiseChartRangeReducer(selectedRange, { type: 'load' })).toEqual({
      selected: { start: '2026-09-01', end: '2026-09-03' },
      applied: { start: '2026-09-01', end: '2026-09-03' },
    })
  })

  it('does not apply incomplete or reversed date ranges', () => {
    const incompleteRange = noiseChartRangeReducer(initialNoiseChartRangeState, {
      type: 'select-start',
      value: '2026-09-04',
    })
    const reversedRange = noiseChartRangeReducer(incompleteRange, {
      type: 'select-end',
      value: '2026-09-03',
    })

    expect(noiseChartRangeReducer(incompleteRange, { type: 'load' }).applied)
      .toEqual({ start: '', end: '' })
    expect(noiseChartRangeReducer(reversedRange, { type: 'load' }).applied)
      .toEqual({ start: '', end: '' })
  })

  it('initializes selected and applied dates together for the default range', () => {
    expect(noiseChartRangeReducer(initialNoiseChartRangeState, {
      type: 'initialize',
      range: { start: '2026-09-01', end: '2026-09-07' },
    })).toEqual({
      selected: { start: '2026-09-01', end: '2026-09-07' },
      applied: { start: '2026-09-01', end: '2026-09-07' },
    })
  })
})

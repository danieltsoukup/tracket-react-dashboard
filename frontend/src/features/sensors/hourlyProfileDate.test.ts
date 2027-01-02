import { describe, expect, it } from 'vitest'
import type { NoiseMeasurement } from './sensors.api.ts'
import { getProfileDateRange } from './hourlyProfileDate.ts'

const measurements: NoiseMeasurement[] = [
  {
    timestamp: '2026-09-13T12:00:00.000Z',
    min: 35,
    max: 60,
    mean: 48,
  },
  {
    timestamp: '2026-09-09T12:00:00.000Z',
    min: 35,
    max: 60,
    mean: 48,
  },
]

describe('getProfileDateRange', () => {
  it('returns the earliest and latest sensor-local dates', () => {
    expect(getProfileDateRange(measurements)).toEqual({
      start: '2026-09-09',
      end: '2026-09-13',
    })
  })

  it('returns empty date bounds when there are no measurements', () => {
    expect(getProfileDateRange([])).toEqual({ start: '', end: '' })
  })
})

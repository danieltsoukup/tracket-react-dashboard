import { describe, expect, it } from 'vitest'
import { prepareHourlyProfileData } from './hourlyProfileData.ts'
import {
  createHourlyChartScale,
  getMeanFadePositions,
  getNoiseY,
} from './hourlyProfileChart.ts'

describe('hourly profile chart geometry', () => {
  it('maps dB values linearly from the bottom to top edge', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 30, max: 50, mean: 40 },
    ])
    const scale = createHourlyChartScale(profile, 40, 100)

    expect(scale.minValue).toBe(30)
    expect(scale.maxValue).toBe(50)
    expect(getNoiseY(30, scale)).toBe(100)
    expect(getNoiseY(40, scale)).toBe(70)
    expect(getNoiseY(50, scale)).toBe(40)
  })

  it('keeps the scale usable when all values are equal', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 25, max: 25, mean: 25 },
    ])
    const scale = createHourlyChartScale(profile)

    expect(scale.maxValue).toBeGreaterThan(scale.minValue)
    expect(getNoiseY(25, scale)).toBe(scale.bottom)
  })

  it('scales the mean fade by standard deviation and keeps zero variance visible', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 30, max: 50, mean: 40 },
    ])
    const scale = createHourlyChartScale(profile, 40, 100)

    expect(getMeanFadePositions(40, 4, scale)).toEqual({
      meanY: 70,
      innerY: 64,
      outerY: 76,
      markerInnerY: 68.5,
      markerOuterY: 71.5,
    })
    expect(getMeanFadePositions(30, 0, scale)).toEqual({
      meanY: 100,
      innerY: 96,
      outerY: 100,
      markerInnerY: 97,
      markerOuterY: 100,
    })
  })

  it('clamps values outside the displayed dB range', () => {
    const scale = createHourlyChartScale([], 40, 100)

    expect(getNoiseY(10, scale)).toBe(100)
    expect(getNoiseY(50, scale)).toBe(40)
  })
})

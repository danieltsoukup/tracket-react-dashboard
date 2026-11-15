import { describe, expect, it } from 'vitest'
import { prepareHourlyProfileData } from './hourlyProfileData.ts'
import {
  createHourlyRadialScale,
  getHourlyAngle,
  getMeanFadeRadii,
  getNoiseRadius,
  getRadialSectorPath,
} from './hourlyProfileRadial.ts'

describe('hourly profile radial geometry', () => {
  it('places hours clockwise with midnight at the top', () => {
    expect(getHourlyAngle(0)).toBe(-Math.PI / 2)
    expect(getHourlyAngle(6)).toBe(0)
    expect(getHourlyAngle(12)).toBe(Math.PI / 2)
    expect(getHourlyAngle(18)).toBe(Math.PI)
  })

  it('maps dB values linearly from the inner to outer radius', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 30, max: 50, mean: 40 },
    ])
    const scale = createHourlyRadialScale(profile, 40, 100)

    expect(scale.minValue).toBe(30)
    expect(scale.maxValue).toBe(50)
    expect(getNoiseRadius(30, scale)).toBe(40)
    expect(getNoiseRadius(40, scale)).toBe(70)
    expect(getNoiseRadius(50, scale)).toBe(100)
  })

  it('keeps the radial scale usable when all values are equal', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 25, max: 25, mean: 25 },
    ])
    const scale = createHourlyRadialScale(profile)

    expect(scale.maxValue).toBeGreaterThan(scale.minValue)
    expect(getNoiseRadius(25, scale)).toBe(scale.innerRadius)
  })

  it('scales the mean fade by the standard deviation and keeps zero variance visible', () => {
    const profile = prepareHourlyProfileData([
      { timestamp: '2026-10-10T02:15:00Z', min: 30, max: 50, mean: 40 },
    ])
    const scale = createHourlyRadialScale(profile, 40, 100)

    expect(getMeanFadeRadii(40, 4, scale)).toEqual({
      meanRadius: 70,
      innerRadius: 64,
      outerRadius: 76,
      markerInnerRadius: 68.5,
      markerOuterRadius: 71.5,
    })
    expect(getMeanFadeRadii(30, 0, scale)).toEqual({
      meanRadius: 40,
      innerRadius: 40,
      outerRadius: 44,
      markerInnerRadius: 40,
      markerOuterRadius: 43,
    })
  })

  it('creates a closed annular sector path', () => {
    const path = getRadialSectorPath(0, 0, 10, 20, 0, Math.PI / 4)

    expect(path).toContain('A 20 20 0 0 1')
    expect(path).toContain('A 10 10 0 0 0')
    expect(path.endsWith('Z')).toBe(true)
  })
})

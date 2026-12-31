import { describe, expect, it } from 'vitest'
import { createHourlyProfilePlot } from './hourlyProfileChart.ts'
import type { HourlyProfilePoint } from './hourlyProfileData.ts'

function createProfilePoint(hour: number, values: Partial<HourlyProfilePoint> = {}): HourlyProfilePoint {
  return {
    hour,
    min: null,
    max: null,
    mean: null,
    meanVariance: null,
    count: 0,
    ...values,
  }
}

describe('hourly profile Plotly chart', () => {
  it('creates range and mean traces for populated hours', () => {
    const profile = Array.from({ length: 24 }, (_, hour) => createProfilePoint(hour))
    profile[8] = createProfilePoint(8, {
      min: 30,
      max: 50,
      mean: 40,
      meanVariance: 4,
      count: 2,
    })

    const plot = createHourlyProfilePlot(profile)
    const rangeTrace = plot.data.find((trace) => trace.type === 'bar')
    const meanTrace = plot.data.find((trace) => trace.type === 'scatter')

    expect(rangeTrace).toMatchObject({
      x: [8.5],
      y: [20],
      base: [30],
      customdata: [8],
      marker: { cornerradius: '50%' },
    })
    expect(meanTrace).toMatchObject({
      x: [8.5],
      y: [40],
      customdata: [8],
      marker: { symbol: 'circle' },
      error_y: { array: [2] },
    })
  })

  it('uses the noise-history axis font, units, and matching horizontal margins', () => {
    const plot = createHourlyProfilePlot([createProfilePoint(0)])

    expect(plot.layout.margin).toMatchObject({ l: 56, r: 24 })
    expect(plot.layout.xaxis).toMatchObject({
      tickvals: [0.5, 6.5, 12.5, 18.5],
      ticktext: ['00:00', '06:00', '12:00', '18:00'],
      tickfont: { size: 12 },
    })
    expect(plot.layout.yaxis).toMatchObject({
      title: { text: 'Noise (dB)', font: { size: 12 } },
      tickfont: { size: 12 },
    })
    expect(plot.layout.shapes).toHaveLength(3)
  })
})

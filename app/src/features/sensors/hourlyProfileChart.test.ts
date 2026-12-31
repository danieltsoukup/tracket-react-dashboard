import { describe, expect, it } from 'vitest'
import { createHourlyProfilePlot } from './hourlyProfileChart.ts'
import type { HourlyProfilePoint } from './hourlyProfileData.ts'

function createProfilePoint(hour: number, values: Partial<HourlyProfilePoint> = {}): HourlyProfilePoint {
  return {
    hour,
    minValues: [],
    meanValues: [],
    maxValues: [],
    count: 0,
    ...values,
  }
}

describe('hourly profile Plotly chart', () => {
  it('creates range, percentile whisker, and mean traces for populated hours', () => {
    const profile = Array.from({ length: 24 }, (_, hour) => createProfilePoint(hour))
    profile[8] = createProfilePoint(8, {
      minValues: [20, 25],
      meanValues: [30, 50],
      maxValues: [40, 60],
      count: 2,
    })

    const plot = createHourlyProfilePlot(profile)
    const rangeTrace = plot.data.find((trace) => trace.type === 'bar')
    const percentileTrace = plot.data.find((trace) => trace.name === '5th to 95th percentile')
    const meanTrace = plot.data.find((trace) => trace.name === 'Mean')

    expect(rangeTrace).toMatchObject({
      x: [8.5],
      y: [20],
      base: [30],
      customdata: [8],
      marker: { cornerradius: '50%' },
    })
    expect(percentileTrace).toMatchObject({
      mode: 'lines',
      x: [8.5, 8.5, null],
      y: [31, 49, null],
    })
    expect(meanTrace).toMatchObject({
      x: [8.5],
      y: [40],
      customdata: [8],
      marker: { symbol: 'circle' },
    })
  })

  it('switches the range, average, and percentile whisker to the selected hourly series', () => {
    const profile = [createProfilePoint(8, {
      minValues: [20, 26],
      meanValues: [30, 50],
      maxValues: [40, 60],
      count: 2,
    })]

    const minimumPlot = createHourlyProfilePlot(profile, 'min')
    const maximumPlot = createHourlyProfilePlot(profile, 'max')
    const minimumRange = minimumPlot.data.find((trace) => trace.type === 'bar')
    const maximumRange = maximumPlot.data.find((trace) => trace.type === 'bar')
    const minimumMean = minimumPlot.data.find((trace) => trace.name === 'Mean')
    const maximumMean = maximumPlot.data.find((trace) => trace.name === 'Mean')

    expect(minimumRange).toMatchObject({ base: [20], y: [6] })
    expect(minimumMean).toMatchObject({ y: [23] })
    expect(minimumPlot.data.find((trace) => trace.name === '5th to 95th percentile'))
      .toMatchObject({ y: [20.3, 25.7, null] })
    expect(maximumRange).toMatchObject({ base: [40], y: [20] })
    expect(maximumMean).toMatchObject({ y: [50] })
    expect(maximumPlot.data.find((trace) => trace.name === '5th to 95th percentile'))
      .toMatchObject({ y: [41, 59, null] })
    expect(minimumPlot.layout.yaxis).toMatchObject({
      title: { text: 'Min Noise (dB)' },
    })
    expect(maximumPlot.layout.yaxis).toMatchObject({
      title: { text: 'Max Noise (dB)' },
    })
  })

  it('uses the noise-history axis font, units, and matching horizontal margins', () => {
    const plot = createHourlyProfilePlot([createProfilePoint(0)])

    expect(plot.layout.margin).toMatchObject({ l: 56, r: 24 })
    expect(plot.layout.xaxis).toMatchObject({
      tickvals: [0.5, 6.5, 12.5, 18.5],
      ticktext: ['00:00', '06:00', '12:00', '18:00'],
      tickfont: { size: 12 },
      ticklabelstandoff: 8,
    })
    expect(plot.layout.yaxis).toMatchObject({
      title: { text: 'Avg Noise (dB)', font: { size: 12 } },
      tickfont: { size: 12 },
      ticklabelstandoff: 8,
    })
    expect(plot.layout.shapes).toHaveLength(3)
  })
})

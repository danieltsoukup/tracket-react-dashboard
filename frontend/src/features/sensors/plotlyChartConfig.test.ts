import { describe, expect, it } from 'vitest'
import { createPlotlyDownloadConfig } from './plotlyChartConfig.ts'

describe('Plotly chart configuration', () => {
  it('always shows only the PNG download control with a Daily Profile filename', () => {
    expect(createPlotlyDownloadConfig(
      'Central Park / West',
      'daily_profile',
      '2027-01-01',
      '2027-01-02',
    )).toMatchObject({
      displayModeBar: true,
      modeBarButtons: [['toImage']],
      toImageButtonOptions: {
        format: 'png',
        filename: 'tracket_central_park_west_daily_profile_2027-01-01_2027-01-02',
      },
    })
  })

  it('uses the applied range in the Noise History filename', () => {
    expect(createPlotlyDownloadConfig(
      'Central Park / West',
      'noise_history',
      '2026-12-29',
      '2027-01-02',
    )).toMatchObject({
      modeBarButtons: [['toImage', 'resetScale2d']],
      toImageButtonOptions: {
        filename: 'tracket_central_park_west_noise_history_2026-12-29_2027-01-02',
      },
    })
  })
})

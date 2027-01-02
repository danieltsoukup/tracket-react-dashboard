export type PlotlyChartName = 'daily_profile' | 'noise_history'

function normalizeFilenamePart(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

export function createPlotlyDownloadConfig(
  location: string,
  chart: PlotlyChartName,
  start: string,
  end: string,
) {
  const locationPart = normalizeFilenamePart(location)

  return {
    responsive: true,
    displayModeBar: true,
    displaylogo: false,
    modeBarButtons: chart === 'noise_history'
      ? [['toImage', 'resetScale2d']]
      : [['toImage']],
    toImageButtonOptions: {
      format: 'png',
      filename: `tracket_${locationPart}_${chart}_${start || 'all'}_${end || 'all'}`,
    },
  } satisfies Partial<import('plotly.js-dist').Config>
}

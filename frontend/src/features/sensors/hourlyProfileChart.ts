import type { Data, Layout } from 'plotly.js-dist'
import { chartColors, chartFont } from '../config.ts'
import { LOCATION_HEALTH_HOURS } from '../locations/locations.config.ts'
import {
  getHourlyProfileValues,
  hourlyProfileMetricButtonLabels,
  summarizeHourlyValues,
} from './hourlyProfileData.ts'
import type {
  HourlyProfileMetric,
  HourlyProfilePoint,
  HourlyProfileSummary,
} from './hourlyProfileData.ts'

export type HourlyProfilePlot = {
  data: Data[]
  layout: Partial<Layout>
}

export const hourlyProfileHoverGuideShapeIndex = 2

type SummarizedHourlyProfilePoint = {
  hour: number
  summary: HourlyProfileSummary
}

export function createHourlyProfilePlot(
  profile: HourlyProfilePoint[],
  metric: HourlyProfileMetric = 'mean',
): HourlyProfilePlot {
  const points = profile
    .map((point) => ({
      hour: point.hour,
      summary: summarizeHourlyValues(getHourlyProfileValues(point, metric)),
    }))
    .filter((point): point is SummarizedHourlyProfilePoint => point.summary !== null)
  const values = points.flatMap(({ summary }) => [summary.min, summary.max, summary.mean])
  const axisPadding = 5
  const minValue = values.length > 0 ? Math.min(...values) - axisPadding : 30
  const maxValue = values.length > 0 ? Math.max(...values) + axisPadding : 40
  const hours = points.map((point) => point.hour + 0.5)
  const fullRangeX = points.flatMap((point) => [point.hour + 0.5, point.hour + 0.5, null])
  const fullRangeY = points.flatMap((point) => [point.summary.min, point.summary.max, null])
  const fullRangeCustomdata = points.flatMap((point) => [point.hour, point.hour, null])

  const data: Data[] = [
    {
      type: 'bar',
      name: '5th to 95th percentile',
      x: hours,
      y: points.map((point) => point.summary.percentile95 - point.summary.percentile05),
      base: points.map((point) => point.summary.percentile05),
      width: 0.62,
      customdata: points.map((point) => point.hour),
      marker: { color: chartColors.fill, cornerradius: '50%' },
      hoverinfo: 'none',
      showlegend: false,
    },
    {
      type: 'scatter',
      mode: 'lines',
      name: 'Full range',
      x: fullRangeX,
      y: fullRangeY,
      customdata: fullRangeCustomdata,
      line: { color: chartColors.mean, width: 2 },
      hoverinfo: 'none',
      showlegend: false,
    },
    {
      type: 'scatter',
      mode: 'markers',
      name: 'Mean',
      x: hours,
      y: points.map((point) => point.summary.mean),
      customdata: points.map((point) => point.hour),
      marker: { color: chartColors.mean, size: 6, symbol: 'circle' },
      hoverinfo: 'none',
      showlegend: false,
    },
  ]

  const nightZone = {
    type: 'rect' as const,
    yref: 'paper' as const,
    y0: 0,
    y1: 1,
    fillcolor: chartColors.nightzone,
    opacity: 0.75,
    line: { width: 0 },
    layer: 'below' as const,
  }

  const layout: Partial<Layout> = {
    autosize: true,
    paper_bgcolor: chartColors.background,
    plot_bgcolor: chartColors.background,
    font: chartFont,
    margin: { t: 12, r: 24, b: 48, l: 56 },
    hovermode: 'closest',
    dragmode: false,
    showlegend: false,
    barmode: 'overlay',
    shapes: [
      {
        ...nightZone,
        xref: 'x',
        x0: 0,
        x1: LOCATION_HEALTH_HOURS.daytimeStart,
      },
      {
        ...nightZone,
        xref: 'x',
        x0: LOCATION_HEALTH_HOURS.daytimeEnd,
        x1: 24,
      },
      {
        type: 'line',
        xref: 'x',
        x0: 0,
        x1: 0,
        yref: 'paper',
        y0: 0,
        y1: 1,
        line: { color: chartColors.spike, width: 1, dash: 'dot' },
        visible: false,
      },
    ],
    xaxis: {
      range: [0, 24],
      tickmode: 'array',
      tickvals: [0.5, 6.5, 12.5, 18.5],
      ticktext: ['00:00', '06:00', '12:00', '18:00'],
      tickfont: chartFont,
      ticklabelstandoff: 8,
      showgrid: false,
      zeroline: false,
      fixedrange: true,
    },
    yaxis: {
      title: { text: `${hourlyProfileMetricButtonLabels[metric]} Noise (dB)`, font: chartFont },
      range: [minValue, maxValue],
      tick0: Math.ceil(minValue / 10) * 10,
      dtick: 10,
      tickfont: chartFont,
      ticklabelstandoff: 8,
      gridcolor: chartColors.grid,
      zeroline: false,
      fixedrange: true,
    },
  }

  return { data, layout }
}

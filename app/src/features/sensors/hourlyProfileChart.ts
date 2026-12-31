import type Plotly from 'plotly.js-dist'
import { chartColors, chartFont } from '../config.ts'
import { LOCATION_HEALTH_HOURS } from '../locations/locations.config.ts'
import type { HourlyProfilePoint } from './hourlyProfileData.ts'

export type HourlyProfilePlot = {
  data: Plotly.Data[]
  layout: Partial<Plotly.Layout>
}

export const hourlyProfileHoverGuideShapeIndex = 2

export function createHourlyProfilePlot(profile: HourlyProfilePoint[]): HourlyProfilePlot {
  const points = profile.filter((point) => (
    point.count > 0 &&
    point.min !== null &&
    point.max !== null &&
    point.mean !== null &&
    point.meanVariance !== null
  ))
  const values = points.flatMap((point) => [point.min!, point.max!, point.mean!])
  const minValue = Math.min(30, ...values)
  const dataMax = Math.max(...values)
  const maxValue = dataMax > minValue ? dataMax : minValue + 10
  const hours = points.map((point) => point.hour + 0.5)

  const data: Plotly.Data[] = [
    {
      type: 'bar',
      name: 'Minimum to maximum',
      x: hours,
      y: points.map((point) => point.max! - point.min!),
      base: points.map((point) => point.min!),
      width: 0.62,
      customdata: points.map((point) => point.hour),
      marker: { color: chartColors.fill, cornerradius: '50%' },
      hoverinfo: 'none',
      showlegend: false,
    },
    {
      type: 'scatter',
      mode: 'markers',
      name: 'Mean',
      x: hours,
      y: points.map((point) => point.mean!),
      customdata: points.map((point) => point.hour),
      marker: { color: chartColors.mean, size: 6, symbol: 'circle' },
      error_y: {
        type: 'data',
        array: points.map((point) => Math.sqrt(point.meanVariance!)),
        color: chartColors.mean,
        thickness: 2,
        width: 0,
        visible: true,
      },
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

  const layout: Partial<Plotly.Layout> = {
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
      showgrid: false,
      zeroline: false,
      fixedrange: true,
    },
    yaxis: {
      title: { text: 'Noise (dB)', font: chartFont },
      range: [minValue, maxValue],
      tick0: Math.ceil(minValue / 10) * 10,
      dtick: 10,
      tickfont: chartFont,
      gridcolor: chartColors.grid,
      zeroline: false,
      fixedrange: true,
    },
  }

  return { data, layout }
}

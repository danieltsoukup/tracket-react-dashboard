import { useEffect, useMemo, useRef, useState } from 'react'
import type Plotly from 'plotly.js-dist'
import type { NoiseMeasurement } from './sensors.api.ts'
import {
  getHourlyProfileValues,
  hourlyProfileMetricButtonLabels,
  hourlyProfileMetricLabels,
  prepareHourlyProfileData,
  summarizeHourlyValues,
} from './hourlyProfileData.ts'
import type { HourlyProfileMetric } from './hourlyProfileData.ts'
import {
  createHourlyProfilePlot,
  hourlyProfileHoverGuideShapeIndex,
} from './hourlyProfileChart.ts'
import { dayNightIcons } from '../config.ts'
import { getTimeOfDayIcon } from './chartTooltip.ts'
import type { TimeOfDayIcon } from './chartTooltip.ts'
import {
  getReadingHealth,
  LOCATION_HEALTH_HOURS,
} from '../locations/locations.config.ts'
import type { LocationHealth } from '../locations/locations.config.ts'

type HourlyProfileTooltip = {
  left: number
  top: number
  hour: number
  timeOfDayIcon: TimeOfDayIcon
  min: number
  max: number
  mean: number
  minHealth: LocationHealth
  maxHealth: LocationHealth
  meanHealth: LocationHealth
}

type HourlyProfileProps = {
  measurements: NoiseMeasurement[]
}

const metricOptions: HourlyProfileMetric[] = ['mean', 'min', 'max']

export function HourlyProfile({ measurements }: HourlyProfileProps) {
  const chartRef = useRef<HTMLDivElement | null>(null)
  const tooltipRef = useRef<HTMLDivElement | null>(null)
  const plotReadyRef = useRef(false)
  const plotGenerationRef = useRef(0)
  const [tooltip, setTooltip] = useState<HourlyProfileTooltip | null>(null)
  const [metric, setMetric] = useState<HourlyProfileMetric>('mean')
  const profile = useMemo(() => prepareHourlyProfileData(measurements), [measurements])
  const hasProfileData = profile.some((point) => point.count > 0)
  const plot = useMemo(() => createHourlyProfilePlot(profile, metric), [metric, profile])

  function showHourTooltip(hour: number, pointX: number, pointY: number) {
    const point = profile[hour]
    const chart = chartRef.current
    const summary = point ? summarizeHourlyValues(getHourlyProfileValues(point, metric)) : null

    if (!chart || !point || !summary) {
      return
    }

    const bounds = chart.getBoundingClientRect()
    const tooltipWidth = tooltipRef.current?.offsetWidth ?? 180
    const preferredLeft = pointX + 14 + tooltipWidth > bounds.width ? pointX - tooltipWidth - 14 : pointX + 14
    const left = Math.max(8, Math.min(preferredLeft, bounds.width - tooltipWidth - 8))
    const localHour = `2000-01-01T${String(point.hour).padStart(2, '0')}:00:00Z`

    setTooltip({
      left,
      top: chart.offsetTop + pointY - 12,
      hour: point.hour,
      timeOfDayIcon: getTimeOfDayIcon(localHour) ?? dayNightIcons.night,
      min: summary.min,
      max: summary.max,
      mean: summary.mean,
      minHealth: getReadingHealth(localHour, summary.min),
      maxHealth: getReadingHealth(localHour, summary.max),
      meanHealth: getReadingHealth(localHour, summary.mean),
    })
  }

  function showFocusedHourTooltip(hour: number) {
    const chart = chartRef.current
    if (!chart) {
      return
    }

    const bounds = chart.getBoundingClientRect()
    showHourTooltip(hour, bounds.width / 2, bounds.height / 2)
    showHourGuide(hour)
  }

  function showHourGuide(hour: number) {
    const chart = chartRef.current
    if (!chart || !plotReadyRef.current) {
      return
    }

    const plotElement = chart as Plotly.PlotlyHTMLElement
    const guideX = hour + 0.5
    const guideShape = hourlyProfileHoverGuideShapeIndex

    void Plotly.relayout(plotElement, {
      [`shapes[${guideShape}].x0`]: guideX,
      [`shapes[${guideShape}].x1`]: guideX,
      [`shapes[${guideShape}].visible`]: true,
    })
  }

  function hideHourGuide() {
    const chart = chartRef.current
    if (!chart || !plotReadyRef.current) {
      return
    }

    void Plotly.relayout(chart as Plotly.PlotlyHTMLElement, {
      [`shapes[${hourlyProfileHoverGuideShapeIndex}].visible`]: false,
    })
  }

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !hasProfileData) {
      return
    }

    const plotElement = chart as Plotly.PlotlyHTMLElement
    const generation = ++plotGenerationRef.current
    let disposed = false
    let touchInteraction = false

    function showEventTooltip(
      point: { customdata?: unknown; xPixel?: number; yPixel?: number } | undefined,
      xPixel: number | undefined,
      yPixel: number | undefined,
      mouseEvent: MouseEvent | undefined,
    ) {
      const hour = Number(point?.customdata)
      const activeChart = chartRef.current
      if (!Number.isInteger(hour) || hour < 0 || hour >= profile.length || !activeChart) {
        return
      }

      const bounds = activeChart.getBoundingClientRect()
      const pointX = xPixel ?? point?.xPixel ?? (
        mouseEvent ? mouseEvent.clientX - bounds.left : bounds.width / 2
      )
      const pointY = yPixel ?? point?.yPixel ?? (
        mouseEvent ? mouseEvent.clientY - bounds.top : bounds.height / 2
      )

      showHourTooltip(hour, pointX, pointY)
      showHourGuide(hour)
    }

    const handleHover = (event: Plotly.PlotHoverEvent) => {
      const point = event.points[0]
      showEventTooltip(point, event.xPixel, event.yPixel, event.event)
    }
    const handleClick = (event: Plotly.PlotMouseEvent) => {
      const point = event.points[0]
      showEventTooltip(point, event.xPixel, event.yPixel, event.event)
    }
    const handleUnhover = () => {
      if (!touchInteraction) {
        setTooltip(null)
        hideHourGuide()
      }
    }
    const handleTouchStart = () => {
      touchInteraction = true
    }
    const handleMouseMove = () => {
      touchInteraction = false
    }
    const handlePointerLeave = () => {
      setTooltip(null)
      hideHourGuide()
    }

    chart.addEventListener('touchstart', handleTouchStart, { passive: true })
    chart.addEventListener('mousemove', handleMouseMove)
    chart.addEventListener('mouseleave', handlePointerLeave)

    void Plotly.newPlot(chart, plot.data, plot.layout, {
      responsive: true,
      displayModeBar: false,
      displaylogo: false,
    }).then(() => {
      if (disposed || generation !== plotGenerationRef.current) {
        return
      }

      plotReadyRef.current = true
      plotElement.on('plotly_hover', handleHover)
      plotElement.on('plotly_click', handleClick)
      plotElement.on('plotly_unhover', handleUnhover)
    }).catch((error: unknown) => {
      if (!disposed) {
        console.error('Failed to render hourly profile chart.', error)
      }
    })

    return () => {
      disposed = true
      chart.removeEventListener('touchstart', handleTouchStart)
      chart.removeEventListener('mousemove', handleMouseMove)
      chart.removeEventListener('mouseleave', handlePointerLeave)

      if (generation === plotGenerationRef.current) {
        plotReadyRef.current = false
        plotElement.removeAllListeners('plotly_hover')
        plotElement.removeAllListeners('plotly_click')
        plotElement.removeAllListeners('plotly_unhover')
        void Plotly.purge(chart)
      }
    }
  }, [hasProfileData, plot, profile])

  if (!hasProfileData) {
    return <p className="hourly-profile__empty">No hourly profile data available.</p>
  }

  return (
    <div className="hourly-profile">
      <div className="hourly-profile__controls">
        <span className="hourly-profile__controls-label">Show</span>
        <div className="noise-chart-toggle" role="group" aria-label="Hourly profile value">
          {metricOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={metric === option
                ? 'noise-chart-toggle__option noise-chart-toggle__option--active'
                : 'noise-chart-toggle__option'}
              aria-pressed={metric === option}
              onClick={() => {
                setTooltip(null)
                setMetric(option)
              }}
            >
              {hourlyProfileMetricButtonLabels[option]}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={chartRef}
        className="hourly-profile-chart"
        role="img"
        aria-label={`Hourly ${hourlyProfileMetricLabels[metric].toLowerCase()} noise by hour of day`}
      />
      <div className="hourly-profile__accessible-controls" role="group" aria-label="Hourly noise profile data points">
        {profile.map((point) => {
          const summary = summarizeHourlyValues(getHourlyProfileValues(point, metric))
          if (!summary) {
            return null
          }

          const label = `${String(point.hour).padStart(2, '0')}:00, lowest ${hourlyProfileMetricLabels[metric].toLowerCase()} ${summary.min.toFixed(1)} dB, average ${summary.mean.toFixed(1)} dB, highest ${hourlyProfileMetricLabels[metric].toLowerCase()} ${summary.max.toFixed(1)} dB`

          return (
            <button
              key={point.hour}
              type="button"
              aria-label={label}
              onFocus={() => showFocusedHourTooltip(point.hour)}
              onBlur={() => {
                setTooltip(null)
                hideHourGuide()
              }}
            />
          )
        })}
      </div>
      {tooltip && (
        <div
          ref={tooltipRef}
          className="noise-chart-tooltip hourly-profile-tooltip"
          style={{ left: tooltip.left, top: tooltip.top }}
          role="status"
        >
          <div className="noise-chart-tooltip__date">
            {`${String(tooltip.hour).padStart(2, '0')}:00–${String((tooltip.hour + 1) % 24).padStart(2, '0')}:00`}
            <span className="material-symbols-outlined" aria-hidden="true">{tooltip.timeOfDayIcon}</span>
          </div>
          {([
            ['Max', tooltip.max, tooltip.maxHealth],
            ['Mean', tooltip.mean, tooltip.meanHealth],
            ['Min', tooltip.min, tooltip.minHealth],
          ] as const).map(([label, value, health]) => (
            <div className="noise-chart-tooltip__value" key={label}>
              <span className="noise-chart-tooltip__label">{label}</span>
              <span
                className={`noise-chart-tooltip__reading noise-chart-tooltip__reading--${health}`}
                style={{ width: `${value.toFixed(1).length}ch` }}
              >
                {value.toFixed(1)}
              </span>
              <span className="noise-chart-tooltip__unit">dB</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type Plotly from 'plotly.js-dist'
import type { NoiseMeasurement } from './sensors.api.ts'
import { prepareHourlyProfileData } from './hourlyProfileData.ts'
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
  minMean: number
  maxMean: number
  mean: number
  minMeanHealth: LocationHealth
  maxMeanHealth: LocationHealth
  meanHealth: LocationHealth
}

type HourlyProfileProps = {
  measurements: NoiseMeasurement[]
}

export function HourlyProfile({ measurements }: HourlyProfileProps) {
  const chartRef = useRef<HTMLDivElement | null>(null)
  const tooltipRef = useRef<HTMLDivElement | null>(null)
  const plotReadyRef = useRef(false)
  const plotGenerationRef = useRef(0)
  const [tooltip, setTooltip] = useState<HourlyProfileTooltip | null>(null)
  const profile = useMemo(() => prepareHourlyProfileData(measurements), [measurements])
  const hasProfileData = profile.some((point) => point.count > 0)
  const plot = useMemo(() => createHourlyProfilePlot(profile), [profile])

  function showHourTooltip(hour: number, pointX: number, pointY: number) {
    const point = profile[hour]
    const chart = chartRef.current

    if (
      !chart ||
      !point ||
      point.count === 0 ||
      point.minMean === null ||
      point.maxMean === null ||
      point.mean === null
    ) {
      return
    }

    const bounds = chart.getBoundingClientRect()
    const tooltipWidth = tooltipRef.current?.offsetWidth ?? 180
    const preferredLeft = pointX + 14 + tooltipWidth > bounds.width ? pointX - tooltipWidth - 14 : pointX + 14
    const left = Math.max(8, Math.min(preferredLeft, bounds.width - tooltipWidth - 8))
    const localHour = `2000-01-01T${String(point.hour).padStart(2, '0')}:00:00Z`

    setTooltip({
      left,
      top: pointY - 12,
      hour: point.hour,
      timeOfDayIcon: getTimeOfDayIcon(localHour) ?? dayNightIcons.night,
      minMean: point.minMean,
      maxMean: point.maxMean,
      mean: point.mean,
      minMeanHealth: getReadingHealth(localHour, point.minMean),
      maxMeanHealth: getReadingHealth(localHour, point.maxMean),
      meanHealth: getReadingHealth(localHour, point.mean),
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
      <div
        ref={chartRef}
        className="hourly-profile-chart"
        role="img"
        aria-label="Average noise by hour of day"
      />
      <div className="hourly-profile__accessible-controls" role="group" aria-label="Hourly noise profile data points">
        {profile.map((point) => {
          if (
            point.count === 0 ||
            point.minMean === null ||
            point.maxMean === null ||
            point.mean === null
          ) {
            return null
          }

          const label = `${String(point.hour).padStart(2, '0')}:00, lowest mean ${point.minMean.toFixed(1)} dB, average mean ${point.mean.toFixed(1)} dB, highest mean ${point.maxMean.toFixed(1)} dB`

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
            ['Max mean', tooltip.maxMean, tooltip.maxMeanHealth],
            ['Mean', tooltip.mean, tooltip.meanHealth],
            ['Min mean', tooltip.minMean, tooltip.minMeanHealth],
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

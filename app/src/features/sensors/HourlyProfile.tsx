import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { NoiseMeasurement } from './sensors.api.ts'
import { prepareHourlyProfileData } from './hourlyProfileData.ts'
import {
  createHourlyChartScale,
  getMeanFadePositions,
  getNoiseY,
} from './hourlyProfileChart.ts'
import { chartColors, dayNightIcons } from '../config.ts'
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

const viewWidth = 360
const viewHeight = 310
const plotLeft = 56
const plotRight = 336
const plotTop = 12
const plotBottom = 270
const hourBandWidth = (plotRight - plotLeft) / 24
const barWidth = hourBandWidth * 0.62
const nightHours = Array.from({ length: 24 }, (_, hour) => hour)
  .filter((hour) => hour < LOCATION_HEALTH_HOURS.daytimeStart || hour >= LOCATION_HEALTH_HOURS.daytimeEnd)

export function HourlyProfile({ measurements }: HourlyProfileProps) {
  const chartRef = useRef<HTMLDivElement | null>(null)
  const tooltipRef = useRef<HTMLDivElement | null>(null)
  const [tooltip, setTooltip] = useState<HourlyProfileTooltip | null>(null)
  const [guideHour, setGuideHour] = useState<number | null>(null)
  const profile = useMemo(() => prepareHourlyProfileData(measurements), [measurements])
  const hasProfileData = profile.some((point) => point.count > 0)
  const scale = useMemo(() => createHourlyChartScale(profile, plotTop, plotBottom), [profile])
  const ticks = useMemo(() => {
    const firstTick = Math.ceil(scale.minValue / 10) * 10
    const values: number[] = []

    for (let value = firstTick; value <= scale.maxValue; value += 10) {
      values.push(value)
    }

    return values
  }, [scale])

  function showHourTooltip(hour: number, clientX: number, clientY: number) {
    const point = profile[hour]
    const chart = chartRef.current

    if (!chart || !point || point.count === 0 || point.min === null || point.max === null || point.mean === null) {
      return
    }

    const bounds = chart.getBoundingClientRect()
    const pointX = clientX - bounds.left
    const pointY = clientY - bounds.top
    const tooltipWidth = tooltipRef.current?.offsetWidth ?? 180
    const preferredLeft = pointX + 14 + tooltipWidth > bounds.width ? pointX - tooltipWidth - 14 : pointX + 14
    const left = Math.max(8, Math.min(preferredLeft, bounds.width - tooltipWidth - 8))
    const localHour = `2000-01-01T${String(point.hour).padStart(2, '0')}:00:00Z`

    setGuideHour(point.hour)
    setTooltip({
      left,
      top: pointY - 12,
      hour: point.hour,
      timeOfDayIcon: getTimeOfDayIcon(localHour) ?? dayNightIcons.night,
      min: point.min,
      max: point.max,
      mean: point.mean,
      minHealth: getReadingHealth(localHour, point.min),
      maxHealth: getReadingHealth(localHour, point.max),
      meanHealth: getReadingHealth(localHour, point.mean),
    })
  }

  function showFocusedHourTooltip(hour: number) {
    const chart = chartRef.current
    if (!chart) {
      return
    }

    const bounds = chart.getBoundingClientRect()
    showHourTooltip(hour, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)
  }

  function handleBarPointerEnter(hour: number, event: PointerEvent<SVGRectElement>) {
    showHourTooltip(hour, event.clientX, event.clientY)
  }

  function handleBarKeyDown(hour: number, event: KeyboardEvent<SVGRectElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      showFocusedHourTooltip(hour)
    }
  }

  if (!hasProfileData) {
    return <p className="hourly-profile__empty">No hourly profile data available.</p>
  }

  return (
    <div className="hourly-profile">
      <div
        ref={chartRef}
        className="hourly-profile-chart"
        onPointerLeave={() => {
          setTooltip(null)
          setGuideHour(null)
        }}
      >
        <svg
          className="hourly-profile-chart__svg"
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label="Average noise by hour of day"
        >
          <defs>
            {profile.map((point) => {
              if (point.count === 0 || point.mean === null || point.meanVariance === null) {
                return null
              }

              const { innerY, outerY, markerInnerY, markerOuterY } =
                getMeanFadePositions(point.mean, point.meanVariance, scale)
              const gradientHeight = outerY - innerY

              return (
                <linearGradient
                  key={point.hour}
                  id={`hourly-profile-mean-${point.hour}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  x2="0"
                  y1={innerY}
                  y2={outerY}
                >
                  <stop offset="0%" stopColor={chartColors.fill} />
                  <stop offset={`${((markerInnerY - innerY) / gradientHeight) * 100}%`} stopColor={chartColors.mean} />
                  <stop offset={`${((markerOuterY - innerY) / gradientHeight) * 100}%`} stopColor={chartColors.mean} />
                  <stop offset="100%" stopColor={chartColors.fill} />
                </linearGradient>
              )
            })}
          </defs>
          {nightHours.map((hour) => (
            <rect
              key={`night-${hour}`}
              className="hourly-profile-chart__night-zone"
              x={plotLeft + hour * hourBandWidth}
              y={plotTop}
              width={hourBandWidth}
              height={plotBottom - plotTop}
            />
          ))}
          {ticks.map((tick) => {
            const y = getNoiseY(tick, scale)

            return (
              <g key={tick}>
                <line
                  className="hourly-profile-chart__grid-line"
                  x1={plotLeft}
                  y1={y}
                  x2={plotRight}
                  y2={y}
                />
                <text className="hourly-profile-chart__axis-label" x={plotLeft - 4} y={y} textAnchor="end" dominantBaseline="central">
                  {tick}
                </text>
              </g>
            )
          })}
          <text
            className="hourly-profile-chart__axis-title"
            x={14}
            y={(plotTop + plotBottom) / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${(plotTop + plotBottom) / 2})`}
          >
            Noise (dB)
          </text>
          {guideHour !== null && (
            <line
              className="hourly-profile-chart__hover-guide"
              x1={plotLeft + (guideHour + 0.5) * hourBandWidth}
              y1={plotTop}
              x2={plotLeft + (guideHour + 0.5) * hourBandWidth}
              y2={plotBottom}
              stroke={chartColors.spike}
              strokeDasharray="3 4"
              strokeWidth="1"
              pointerEvents="none"
            />
          )}
          {profile.map((point) => {
            if (
              point.count === 0 ||
              point.min === null ||
              point.max === null ||
              point.mean === null ||
              point.meanVariance === null
            ) {
              return null
            }

            const x = plotLeft + (point.hour + 0.5) * hourBandWidth
            const minY = getNoiseY(point.min, scale)
            const maxY = getNoiseY(point.max, scale)
            const { innerY, outerY } = getMeanFadePositions(point.mean, point.meanVariance, scale)
            const hourLabel = `${String(point.hour).padStart(2, '0')}:00`
            const accessibleLabel = `${hourLabel}, minimum ${point.min.toFixed(1)} dB, mean ${point.mean.toFixed(1)} dB, maximum ${point.max.toFixed(1)} dB`

            return (
              <g key={point.hour}>
                <rect
                  className="hourly-profile-chart__range"
                  x={x - barWidth / 2}
                  y={maxY}
                  width={barWidth}
                  height={Math.max(1, minY - maxY)}
                  rx={barWidth / 2}
                  fill={chartColors.fill}
                  role="button"
                  tabIndex={0}
                  aria-label={accessibleLabel}
                  onPointerEnter={(event) => handleBarPointerEnter(point.hour, event)}
                  onFocus={() => showFocusedHourTooltip(point.hour)}
                  onBlur={() => {
                    setTooltip(null)
                    setGuideHour(null)
                  }}
                  onClick={(event) => showHourTooltip(point.hour, event.clientX, event.clientY)}
                  onKeyDown={(event) => handleBarKeyDown(point.hour, event)}
                />
                <rect
                  className="hourly-profile-chart__mean"
                  x={x - barWidth / 2}
                  y={innerY}
                  width={barWidth}
                  height={outerY - innerY}
                  rx={barWidth / 2}
                  fill={`url(#hourly-profile-mean-${point.hour})`}
                  pointerEvents="none"
                />
              </g>
            )
          })}
          {[0, 6, 12, 18].map((hour) => (
            <text
              key={hour}
              className="hourly-profile-chart__hour-label"
              x={plotLeft + (hour + 0.5) * hourBandWidth}
              y={290}
              textAnchor="middle"
            >
              {`${String(hour).padStart(2, '0')}:00`}
            </text>
          ))}
        </svg>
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

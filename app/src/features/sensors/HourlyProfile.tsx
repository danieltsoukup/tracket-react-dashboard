import { useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { NoiseMeasurement } from './sensors.api.ts'
import { prepareHourlyProfileData } from './hourlyProfileData.ts'
import {
  createHourlyRadialScale,
  getHourlyAngle,
  getNoiseRadius,
  getRadialSectorPath,
} from './hourlyProfileRadial.ts'
import { chartColors, dayNightIcons } from '../config.ts'
import { getTimeOfDayIcon } from './chartTooltip.ts'
import type { TimeOfDayIcon } from './chartTooltip.ts'
import {
  getReadingHealth,
  LOCATION_HEALTH_HOURS,
} from '../locations/locations.config.ts'
import type { LocationHealth } from '../locations/locations.config.ts'
import { getSensorLocalDate } from '../../utils/sensorLocalTime.ts'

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
const viewHeight = 330
const centerX = viewWidth / 2
const centerY = 145
const radialBandWidth = 4
const hourBandWidth = (Math.PI * 2) / 24
const barAngleWidth = hourBandWidth * 0.62
const nightHours = Array.from({ length: 24 }, (_, hour) => hour)
  .filter((hour) => hour < LOCATION_HEALTH_HOURS.daytimeStart || hour >= LOCATION_HEALTH_HOURS.daytimeEnd)

const profileDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const profileYearFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  timeZone: 'UTC',
})

function formatProfileDateRange(measurements: NoiseMeasurement[]) {
  const dates = measurements
    .map((measurement) => getSensorLocalDate(measurement.timestamp))
    .filter(Boolean)
    .sort()
  const startDate = dates[0]
  const endDate = dates.at(-1)

  if (!startDate || !endDate) {
    return ''
  }

  const start = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)
  const startLabel = profileDateFormatter.format(start)
  const endLabel = profileDateFormatter.format(end)
  const startYear = profileYearFormatter.format(start)
  const endYear = profileYearFormatter.format(end)

  if (startDate === endDate) {
    return `${startLabel}, ${startYear}`
  }

  if (start.getUTCFullYear() !== end.getUTCFullYear()) {
    return `${startLabel}, ${startYear}-${endLabel}, ${endYear}`
  }

  if (start.getUTCMonth() !== end.getUTCMonth()) {
    return `${startLabel}-${endLabel}, ${endYear}`
  }

  return `${startLabel}-${end.getUTCDate()}, ${endYear}`
}

export function HourlyProfile({ measurements }: HourlyProfileProps) {
  const chartRef = useRef<HTMLDivElement | null>(null)
  const tooltipRef = useRef<HTMLDivElement | null>(null)
  const [tooltip, setTooltip] = useState<HourlyProfileTooltip | null>(null)
  const profile = useMemo(() => prepareHourlyProfileData(measurements), [measurements])
  const hasProfileData = profile.some((point) => point.count > 0)
  const profileDateRange = formatProfileDateRange(measurements)
  const scale = useMemo(() => createHourlyRadialScale(profile), [profile])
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

  function handleBarPointerEnter(hour: number, event: PointerEvent<SVGPathElement>) {
    showHourTooltip(hour, event.clientX, event.clientY)
  }

  function handleBarKeyDown(hour: number, event: KeyboardEvent<SVGPathElement>) {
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
        onPointerLeave={() => setTooltip(null)}
      >
        <svg
          className="hourly-profile-chart__svg"
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          role="group"
          aria-label="Average noise by hour of day"
        >
          <title>{`Average noise by hour of day${profileDateRange ? `, ${profileDateRange}` : ''}`}</title>
          {nightHours.map((hour) => {
            const angle = getHourlyAngle(hour)
            const startAngle = angle - hourBandWidth / 2

            return (
              <path
                key={`night-${hour}`}
                className="hourly-profile-chart__night-zone"
                d={getRadialSectorPath(
                  centerX,
                  centerY,
                  scale.innerRadius - 8,
                  scale.outerRadius + 8,
                  startAngle,
                  startAngle + hourBandWidth,
                )}
              />
            )
          })}
          {ticks.map((tick) => {
            const radius = getNoiseRadius(tick, scale)

            return (
              <circle key={tick} className="hourly-profile-chart__grid-circle" cx={centerX} cy={centerY} r={radius} />
            )
          })}
          {profile.map((point) => {
            if (point.count === 0 || point.min === null || point.max === null || point.mean === null) {
              return null
            }

            const angle = getHourlyAngle(point.hour)
            const startAngle = angle - barAngleWidth / 2
            const endAngle = angle + barAngleWidth / 2
            const minRadius = getNoiseRadius(point.min, scale)
            const maxRadius = getNoiseRadius(point.max, scale)
            const meanRadius = getNoiseRadius(point.mean, scale)
            const halfBand = radialBandWidth / 2
            const meanInnerRadius = Math.max(scale.innerRadius - 8, meanRadius - halfBand)
            const meanOuterRadius = Math.min(scale.outerRadius + 8, meanRadius + halfBand)
            const hourLabel = `${String(point.hour).padStart(2, '0')}:00`
            const accessibleLabel = `${hourLabel}, minimum ${point.min.toFixed(1)} dB, mean ${point.mean.toFixed(1)} dB, maximum ${point.max.toFixed(1)} dB`

            return (
              <g key={point.hour}>
                <path
                  className="hourly-profile-chart__range"
                  d={getRadialSectorPath(centerX, centerY, minRadius, Math.max(minRadius + 1, maxRadius), startAngle, endAngle)}
                  fill={chartColors.fill}
                  role="button"
                  tabIndex={0}
                  aria-label={accessibleLabel}
                  onPointerEnter={(event) => handleBarPointerEnter(point.hour, event)}
                  onFocus={() => showFocusedHourTooltip(point.hour)}
                  onBlur={() => setTooltip(null)}
                  onClick={(event) => showHourTooltip(point.hour, event.clientX, event.clientY)}
                  onKeyDown={(event) => handleBarKeyDown(point.hour, event)}
                />
                <path
                  className="hourly-profile-chart__mean"
                  d={getRadialSectorPath(centerX, centerY, meanInnerRadius, meanOuterRadius, startAngle, endAngle)}
                  fill={chartColors.mean}
                  pointerEvents="none"
                />
              </g>
            )
          })}
          <g className="hourly-profile-chart__grid-labels">
            {ticks.map((tick) => {
              const radius = getNoiseRadius(tick, scale)

              return (
                <text key={tick} x={centerX + radius * 0.72} y={centerY - radius * 0.72 - 3}>
                  {tick}
                </text>
              )
            })}
          </g>
          {[0, 6, 12, 18].map((hour) => {
            const angle = getHourlyAngle(hour)
            const labelRadius = scale.outerRadius + 23

            return (
              <text
                key={hour}
                className="hourly-profile-chart__hour-label"
                x={centerX + labelRadius * Math.cos(angle)}
                y={centerY + labelRadius * Math.sin(angle)}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {`${String(hour).padStart(2, '0')}:00`}
              </text>
            )
          })}
          <text className="hourly-profile-chart__date" x={centerX} y={viewHeight - 10} textAnchor="middle">
            {profileDateRange}
          </text>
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

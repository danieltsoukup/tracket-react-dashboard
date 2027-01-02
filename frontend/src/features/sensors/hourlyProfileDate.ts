import type { NoiseMeasurement } from './sensors.api.ts'
import { getSensorLocalDate } from '../../utils/sensorLocalTime.ts'

const profileDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const profileYearFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  timeZone: 'UTC',
})

export function getProfileDateRange(measurements: NoiseMeasurement[]) {
  const dates = measurements
    .map((measurement) => getSensorLocalDate(measurement.timestamp))
    .filter(Boolean)
    .sort()
  return {
    start: dates[0] ?? '',
    end: dates.at(-1) ?? '',
  }
}

export function formatProfileDateRange(measurements: NoiseMeasurement[]) {
  const { start: startDate, end: endDate } = getProfileDateRange(measurements)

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

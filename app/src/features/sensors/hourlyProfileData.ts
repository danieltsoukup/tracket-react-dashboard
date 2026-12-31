/*
  * @description This file contains the function to prepare hourly profile data from noise measurements.
  */
import type { NoiseMeasurement } from './sensors.api.ts'
import { getSensorLocalHour } from '../../utils/sensorLocalTime.ts'

export type HourlyProfilePoint = {
  hour: number
  minMean: number | null
  maxMean: number | null
  mean: number | null
  meanPercentile05: number | null
  meanPercentile95: number | null
  count: number
}

type HourlyTotals = {
  mean: number
  meanValues: number[]
  count: number
}

function getPercentile(values: number[], percentile: number): number {
  const sortedValues = [...values].sort((left, right) => left - right)
  const position = (sortedValues.length - 1) * percentile
  const lowerIndex = Math.floor(position)
  const upperIndex = Math.ceil(position)
  const interpolation = position - lowerIndex

  return sortedValues[lowerIndex] +
    (sortedValues[upperIndex] - sortedValues[lowerIndex]) * interpolation
}

export function prepareHourlyProfileData(measurements: NoiseMeasurement[]): HourlyProfilePoint[] {
  /*
    * Prepare hourly profile summaries of measurement means for each sensor-local hour.
  */
  const hourlyTotals: HourlyTotals[] = Array.from({ length: 24 }, () => ({
    mean: 0,
    meanValues: [],
    count: 0,
  }))

  measurements.forEach((measurement) => {
    const hour = getSensorLocalHour(measurement.timestamp)

    if (hour === null) {
      return
    }

    const totals = hourlyTotals[hour]
    const count = totals.count + 1
    totals.mean += (measurement.mean - totals.mean) / count
    totals.meanValues.push(measurement.mean)
    totals.count = count
  })

  return hourlyTotals.map((totals, hour) => ({
    hour,
    minMean: totals.count > 0 ? Math.min(...totals.meanValues) : null,
    maxMean: totals.count > 0 ? Math.max(...totals.meanValues) : null,
    mean: totals.count > 0 ? totals.mean : null,
    meanPercentile05: totals.count > 0 ? getPercentile(totals.meanValues, 0.05) : null,
    meanPercentile95: totals.count > 0 ? getPercentile(totals.meanValues, 0.95) : null,
    count: totals.count,
  }))
}

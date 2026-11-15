/*
  * @description This file contains the function to prepare hourly profile data from noise measurements.
  */
import type { NoiseMeasurement } from './sensors.api.ts'
import { getSensorLocalHour } from '../../utils/sensorLocalTime.ts'

export type HourlyProfilePoint = {
  hour: number
  min: number | null
  max: number | null
  mean: number | null
  meanVariance: number | null
  count: number
}

type HourlyTotals = {
  min: number
  max: number
  mean: number
  meanSquaredDeviation: number
  count: number
}

export function prepareHourlyProfileData(measurements: NoiseMeasurement[]): HourlyProfilePoint[] {
  /*
    * Prepare hourly profile data from noise measurements.
    * The function calculates the average min, max, and mean values for each hour of the day (0-23).
  */
  const hourlyTotals: HourlyTotals[] = Array.from({ length: 24 }, () => ({
    min: 0,
    max: 0,
    mean: 0,
    meanSquaredDeviation: 0,
    count: 0,
  }))

  measurements.forEach((measurement) => {
    const hour = getSensorLocalHour(measurement.timestamp)

    if (hour === null) {
      return
    }

    const totals = hourlyTotals[hour]
    totals.min += measurement.min
    totals.max += measurement.max
    const count = totals.count + 1
    /* Welford's algo for online variance calc */
    const meanDelta = measurement.mean - totals.mean
    totals.mean += meanDelta / count
    totals.meanSquaredDeviation += meanDelta * (measurement.mean - totals.mean)
    totals.count = count
  })

  return hourlyTotals.map((totals, hour) => ({
    hour,
    min: totals.count > 0 ? totals.min / totals.count : null,
    max: totals.count > 0 ? totals.max / totals.count : null,
    mean: totals.count > 0 ? totals.mean : null,
    meanVariance: totals.count > 0 ? Math.max(0, totals.meanSquaredDeviation / totals.count) : null,
    count: totals.count,
  }))
}

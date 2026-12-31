/*
  * @description This file contains the function to prepare hourly profile data from noise measurements.
  */
import type { NoiseMeasurement } from './sensors.api.ts'
import { getSensorLocalHour } from '../../utils/sensorLocalTime.ts'

export type HourlyProfileMetric = 'mean' | 'min' | 'max'

export type HourlyProfilePoint = {
  hour: number
  minValues: number[]
  meanValues: number[]
  maxValues: number[]
  count: number
}

export const hourlyProfileMetricLabels: Record<HourlyProfileMetric, string> = {
  mean: 'Mean',
  min: 'Minimum',
  max: 'Maximum',
}

export const hourlyProfileMetricButtonLabels: Record<HourlyProfileMetric, string> = {
  mean: 'Mean',
  min: 'Min',
  max: 'Max',
}

export type HourlyProfileSummary = {
  min: number
  max: number
  mean: number
  percentile05: number
  percentile95: number
}

const seriesKeyByMetric: Record<HourlyProfileMetric, keyof Pick<
  HourlyProfilePoint,
  'meanValues' | 'minValues' | 'maxValues'
>> = {
  mean: 'meanValues',
  min: 'minValues',
  max: 'maxValues',
}

export function getHourlyProfileValues(
  point: HourlyProfilePoint,
  metric: HourlyProfileMetric,
): number[] {
  return point[seriesKeyByMetric[metric]]
}

function getPercentile(sortedValues: number[], percentile: number): number {
  const position = (sortedValues.length - 1) * percentile
  const lowerIndex = Math.floor(position)
  const upperIndex = Math.ceil(position)
  const interpolation = position - lowerIndex

  return sortedValues[lowerIndex] +
    (sortedValues[upperIndex] - sortedValues[lowerIndex]) * interpolation
}

export function summarizeHourlyValues(values: number[]): HourlyProfileSummary | null {
  if (values.length === 0) {
    return null
  }

  const sortedValues = [...values].sort((left, right) => left - right)

  return {
    min: sortedValues[0],
    max: sortedValues[sortedValues.length - 1],
    mean: values.reduce((total, value) => total + value, 0) / values.length,
    percentile05: getPercentile(sortedValues, 0.05),
    percentile95: getPercentile(sortedValues, 0.95),
  }
}

export function prepareHourlyProfileData(measurements: NoiseMeasurement[]): HourlyProfilePoint[] {
  /*
    * Group min, mean, and max readings by sensor-local hour.
  */
  const hourlyTotals: HourlyProfilePoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    minValues: [],
    meanValues: [],
    maxValues: [],
    count: 0,
  }))

  measurements.forEach((measurement) => {
    const hour = getSensorLocalHour(measurement.timestamp)

    if (hour === null) {
      return
    }

    const totals = hourlyTotals[hour]
    totals.minValues.push(measurement.min)
    totals.meanValues.push(measurement.mean)
    totals.maxValues.push(measurement.max)
    totals.count += 1
  })

  return hourlyTotals
}

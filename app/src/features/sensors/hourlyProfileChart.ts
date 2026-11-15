import type { HourlyProfilePoint } from './hourlyProfileData.ts'

export type HourlyChartScale = {
  minValue: number
  maxValue: number
  top: number
  bottom: number
}

const minimumMeanMarkerLength = 3
const meanFadePadding = 1

export function createHourlyChartScale(
  profile: HourlyProfilePoint[],
  top = 12,
  bottom = 270,
): HourlyChartScale {
  const values = profile
    .flatMap((point) => [point.min, point.max, point.mean])
    .filter((value): value is number => value !== null)
  const minValue = Math.min(30, ...values)
  const dataMax = Math.max(...values)

  return {
    minValue,
    maxValue: dataMax > minValue ? dataMax : minValue + 10,
    top,
    bottom,
  }
}

export function getNoiseY(value: number, scale: HourlyChartScale): number {
  const valueRatio = (value - scale.minValue) / (scale.maxValue - scale.minValue)
  const clampedRatio = Math.max(0, Math.min(1, valueRatio))

  return scale.bottom - clampedRatio * (scale.bottom - scale.top)
}

export function getMeanFadePositions(
  mean: number,
  variance: number,
  scale: HourlyChartScale,
): {
  meanY: number
  innerY: number
  outerY: number
  markerInnerY: number
  markerOuterY: number
} {
  const meanY = getNoiseY(mean, scale)
  const pixelsPerDb = (scale.bottom - scale.top) / (scale.maxValue - scale.minValue)
  const markerLength = Math.min(minimumMeanMarkerLength, scale.bottom - scale.top)
  const markerInnerY = Math.min(
    Math.max(meanY - markerLength / 2, scale.top),
    scale.bottom - markerLength,
  )
  const markerOuterY = markerInnerY + markerLength
  const varianceHalfWidth = Math.sqrt(Math.max(0, variance)) * pixelsPerDb

  return {
    meanY,
    innerY: Math.max(
      scale.top,
      Math.min(meanY - varianceHalfWidth, markerInnerY - meanFadePadding),
    ),
    outerY: Math.min(
      scale.bottom,
      Math.max(meanY + varianceHalfWidth, markerOuterY + meanFadePadding),
    ),
    markerInnerY,
    markerOuterY,
  }
}

import type { HourlyProfilePoint } from './hourlyProfileData.ts'

export type HourlyRadialScale = {
  minValue: number
  maxValue: number
  innerRadius: number
  outerRadius: number
}

const minimumMeanMarkerLength = 3
const meanFadePadding = 1

export function createHourlyRadialScale(
  profile: HourlyProfilePoint[],
  innerRadius = 38,
  outerRadius = 118,
): HourlyRadialScale {
  const values = profile
    .flatMap((point) => [point.min, point.max, point.mean])
    .filter((value): value is number => value !== null)
  const minValue = Math.min(30, ...values)
  const dataMax = Math.max(...values)

  return {
    minValue,
    maxValue: dataMax > minValue ? dataMax : minValue + 10,
    innerRadius,
    outerRadius,
  }
}

export function getHourlyAngle(hour: number): number {
  return (hour / 24) * Math.PI * 2 - Math.PI / 2
}

export function getNoiseRadius(value: number, scale: HourlyRadialScale): number {
  const valueRatio = (value - scale.minValue) / (scale.maxValue - scale.minValue)
  const clampedRatio = Math.max(0, Math.min(1, valueRatio))

  return scale.innerRadius + clampedRatio * (scale.outerRadius - scale.innerRadius)
}

export function getMeanFadeRadii(
  mean: number,
  variance: number,
  scale: HourlyRadialScale,
): {
  meanRadius: number
  innerRadius: number
  outerRadius: number
  markerInnerRadius: number
  markerOuterRadius: number
} {
  const meanRadius = getNoiseRadius(mean, scale)
  const radiusPerDb = (scale.outerRadius - scale.innerRadius) / (scale.maxValue - scale.minValue)
  const markerLength = Math.min(minimumMeanMarkerLength, scale.outerRadius - scale.innerRadius)
  const markerInnerRadius = Math.min(
    Math.max(meanRadius - markerLength / 2, scale.innerRadius),
    scale.outerRadius - markerLength,
  )
  const markerOuterRadius = markerInnerRadius + markerLength
  const varianceHalfWidth = Math.sqrt(Math.max(0, variance)) * radiusPerDb

  return {
    meanRadius,
    innerRadius: Math.max(
      scale.innerRadius,
      Math.min(meanRadius - varianceHalfWidth, markerInnerRadius - meanFadePadding),
    ),
    outerRadius: Math.min(
      scale.outerRadius,
      Math.max(meanRadius + varianceHalfWidth, markerOuterRadius + meanFadePadding),
    ),
    markerInnerRadius,
    markerOuterRadius,
  }
}

export function getRadialSectorPath(
  centerX: number,
  centerY: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStartX = centerX + outerRadius * Math.cos(startAngle)
  const outerStartY = centerY + outerRadius * Math.sin(startAngle)
  const outerEndX = centerX + outerRadius * Math.cos(endAngle)
  const outerEndY = centerY + outerRadius * Math.sin(endAngle)
  const innerEndX = centerX + innerRadius * Math.cos(endAngle)
  const innerEndY = centerY + innerRadius * Math.sin(endAngle)
  const innerStartX = centerX + innerRadius * Math.cos(startAngle)
  const innerStartY = centerY + innerRadius * Math.sin(startAngle)
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0

  return [
    `M ${outerStartX} ${outerStartY}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEndX} ${outerEndY}`,
    `L ${innerEndX} ${innerEndY}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStartX} ${innerStartY}`,
    'Z',
  ].join(' ')
}

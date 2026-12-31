import type { NoiseGranularity } from './sensors.api.ts'

export function getNoiseRequestKey(
  sensorId: number,
  latestTimestamp: string,
  granularity: NoiseGranularity,
  start: string | undefined,
  end: string | undefined,
) {
  return `${sensorId}:${latestTimestamp}:${granularity}:${start}:${end}`
}

export function shouldShowInitialSensorLoading({
  isLocationLoading,
  hasValidSensorId,
  hasCurrentLocation,
  hasLocationError,
  hasCurrentNoiseResult,
}: {
  isLocationLoading: boolean
  hasValidSensorId: boolean
  hasCurrentLocation: boolean
  hasLocationError: boolean
  hasCurrentNoiseResult: boolean
}) {
  return isLocationLoading || (
    hasValidSensorId &&
    !hasLocationError &&
    (!hasCurrentLocation || !hasCurrentNoiseResult)
  )
}

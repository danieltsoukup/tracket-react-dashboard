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
  sensorId,
  locationId,
  hasLocationError,
  noiseDataSensorId,
  failedNoiseSensorId,
  isNoiseLoading,
  hasMeasurements,
}: {
  isLocationLoading: boolean
  hasValidSensorId: boolean
  sensorId: number
  locationId: number | undefined
  hasLocationError: boolean
  noiseDataSensorId: number | null
  failedNoiseSensorId: number | null
  isNoiseLoading: boolean
  hasMeasurements: boolean
}) {
  if (isLocationLoading) {
    return true
  }

  if (!hasValidSensorId || hasLocationError) {
    return false
  }

  if (locationId !== sensorId) {
    return true
  }

  if (noiseDataSensorId !== sensorId && failedNoiseSensorId !== sensorId) {
    return true
  }

  return isNoiseLoading && !hasMeasurements
}

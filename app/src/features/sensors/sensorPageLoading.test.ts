import { describe, expect, it } from 'vitest'
import { getNoiseRequestKey, shouldShowInitialSensorLoading } from './sensorPageLoading.ts'

describe('shouldShowInitialSensorLoading', () => {
  const baseState = {
    isLocationLoading: false,
    hasValidSensorId: true,
    sensorId: 12,
    locationId: 12,
    hasLocationError: false,
    noiseDataSensorId: null,
    failedNoiseSensorId: null,
    isNoiseLoading: false,
    hasMeasurements: false,
  }

  it('keeps loading through the gap before the initial noise effect starts', () => {
    expect(shouldShowInitialSensorLoading(baseState)).toBe(true)
  })

  it('stops loading when the current sensor noise request succeeds or fails', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      noiseDataSensorId: baseState.sensorId,
    })).toBe(false)
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      failedNoiseSensorId: baseState.sensorId,
    })).toBe(false)
  })

  it('keeps the existing page visible during refreshes with current sensor data', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      noiseDataSensorId: baseState.sensorId,
      isNoiseLoading: true,
      hasMeasurements: true,
    })).toBe(false)
  })

  it('keeps stale location data hidden while the route sensor changes', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      sensorId: 13,
    })).toBe(true)
  })

  it('does not show the loading state for an invalid ID or location error', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasValidSensorId: false,
    })).toBe(false)
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasLocationError: true,
    })).toBe(false)
  })
})

describe('getNoiseRequestKey', () => {
  it('distinguishes requests by sensor, range, and granularity', () => {
    expect(getNoiseRequestKey(12, 'latest', 'hourly', 'start', 'end'))
      .not.toBe(getNoiseRequestKey(13, 'latest', 'hourly', 'start', 'end'))
    expect(getNoiseRequestKey(12, 'latest', 'hourly', 'start', 'end'))
      .not.toBe(getNoiseRequestKey(12, 'latest', 'raw', 'start', 'end'))
    expect(getNoiseRequestKey(12, 'latest', 'hourly', 'start', 'end'))
      .not.toBe(getNoiseRequestKey(12, 'latest', 'hourly', 'next-start', 'end'))
  })
})

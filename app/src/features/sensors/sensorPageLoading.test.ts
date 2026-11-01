import { describe, expect, it } from 'vitest'
import { getNoiseRequestKey, shouldShowInitialSensorLoading } from './sensorPageLoading.ts'

describe('shouldShowInitialSensorLoading', () => {
  const baseState = {
    isLocationLoading: false,
    hasValidSensorId: true,
    hasCurrentLocation: true,
    hasLocationError: false,
    hasCurrentNoiseResult: false,
  }

  it('keeps loading through the gap before the initial noise effect starts', () => {
    expect(shouldShowInitialSensorLoading(baseState)).toBe(true)
  })

  it('stops loading when the current sensor noise request succeeds or fails', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasCurrentNoiseResult: true,
    })).toBe(false)
  })

  it('keeps loading while the current sensor location is unavailable', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasCurrentLocation: false,
    })).toBe(true)
  })

  it('does not show the loading state for invalid IDs or location errors', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasValidSensorId: false,
    })).toBe(false)
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      hasLocationError: true,
    })).toBe(false)
  })

  it('keeps loading while location lookup is pending, even before validating the ID', () => {
    expect(shouldShowInitialSensorLoading({
      ...baseState,
      isLocationLoading: true,
      hasValidSensorId: false,
    })).toBe(true)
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

/**
 * @file SensorPage.tsx
 * @description Page for displaying sensor details.
 */
import { useEffect, useReducer, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchLocation } from '../locations/locations.api.ts'
import { getLocationHealth, getLocationIcon, isLocationActive } from '../locations/locations.config.ts'
import type { Location } from '../locations/locations.types.ts'
import { fetchSensorNoise, type NoiseGranularity, type NoiseMeasurement } from './sensors.api.ts'
import { fetchSensorAnnotations, type Annotation } from './annotations.api.ts'
import { LatestNoiseReading } from './LatestNoiseReading.tsx'
import { HourlyProfile } from './HourlyProfile.tsx'
import { formatProfileDateRange, getProfileDateRange } from './hourlyProfileDate.ts'
import { NoiseChart } from './NoiseChart.tsx'
import { prepareNoiseChartData, type NoiseChartData } from './noiseChartData.ts'
import { initialNoiseChartRangeState, noiseChartRangeReducer } from './noiseChartRange.ts'
import { SensorLocationMap } from './SensorLocationMap.tsx'
import { SensorPanel } from './SensorPanel.tsx'
import { getNoiseRequestKey, shouldShowInitialSensorLoading } from './sensorPageLoading.ts'
import { getSensorLocalDate, shiftSensorLocalDate, toSensorLocalTimestamp } from '../../utils/sensorLocalTime.ts'
import { dayNightIcons } from '../config.ts'
import { NoiseInfoDialog, NoiseLimitsLink } from '../infoModal.tsx'
import { isNoiseRangeAllowedForGranularity } from './noiseChartRange.ts'
import { EnvironmentalNoiseCard } from './EnvironmentalNoiseCard.tsx'

type LocationResult =
  | { sensorId: number; location: Location; error: null }
  | { sensorId: number; location: null; error: string }

function getAnnotationTimeRange(chartStart: string, chartEnd: string, latestTimestamp: string) {
  const startTime = toSensorLocalTimestamp(chartStart, '00:00:00', latestTimestamp)
  const endDateTimestamp = Date.parse(`${chartEnd}T00:00:00Z`)
  const endDate = Number.isFinite(endDateTimestamp)
    ? new Date(endDateTimestamp + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    : ''
  const endTime = toSensorLocalTimestamp(endDate, '00:00:00', latestTimestamp)

  return { startTime, endTime }
}

function SensorPage() {
  const { sensorId } = useParams<{ sensorId: string }>()
  const [locationResult, setLocationResult] = useState<LocationResult | null>(null)
  const [measurements, setMeasurements] = useState<NoiseMeasurement[]>([])
  const [chartData, setChartData] = useState<NoiseChartData>(() => prepareNoiseChartData([]))
  const [hourlyMeasurements, setHourlyMeasurements] = useState<NoiseMeasurement[]>([])
  const [profileMeasurements, setProfileMeasurements] = useState<NoiseMeasurement[]>([])
  const [granularity, setGranularity] = useState<NoiseGranularity>('hourly')
  const [isRawRangeWarningOpen, setIsRawRangeWarningOpen] = useState(false)
  const [noiseChartRange, dispatchNoiseChartRange] = useReducer(
    noiseChartRangeReducer,
    initialNoiseChartRangeState,
  )
  const { selected: selectedNoiseRange, applied: appliedNoiseRange } = noiseChartRange
  const [isNoiseRequestLoading, setIsNoiseRequestLoading] = useState(false)
  const [noiseDataSensorId, setNoiseDataSensorId] = useState<number | null>(null)
  const [failedNoiseSensorId, setFailedNoiseSensorId] = useState<number | null>(null)
  const [noiseError, setNoiseError] = useState<string | null>(null)
  const [annotationRequestResult, setAnnotationRequestResult] = useState<{
    key: string
    annotations: Annotation[] | null
    error: string | null
  } | null>(null)
  const measurementsCache = useRef(new Map<string, NoiseMeasurement[]>())
  const annotationsCache = useRef(new Map<string, Annotation[]>())
  const parsedSensorId = Number(sensorId)
  const hasValidSensorId = Number.isInteger(parsedSensorId) && parsedSensorId > 0
  const currentLocationResult = locationResult?.sensorId === parsedSensorId ? locationResult : null
  const location = currentLocationResult?.location ?? null
  const locationError = !hasValidSensorId
    ? 'The sensor ID is invalid.'
    : currentLocationResult?.error ?? null
  const isLocationLoading = hasValidSensorId && currentLocationResult === null
  const hasCurrentLocation = location?.id === parsedSensorId
  const hasValidNoiseRange = Boolean(
    appliedNoiseRange.start && appliedNoiseRange.end && appliedNoiseRange.start <= appliedNoiseRange.end,
  )
  const hasValidSelectedNoiseRange = Boolean(
    selectedNoiseRange.start && selectedNoiseRange.end && selectedNoiseRange.start <= selectedNoiseRange.end,
  )
  const isNoiseLoading = hasValidNoiseRange && isNoiseRequestLoading
  const annotationTimeRange = hasCurrentLocation && location && hasValidNoiseRange
    ? getAnnotationTimeRange(appliedNoiseRange.start, appliedNoiseRange.end, location.latestTimestamp)
    : null
  const annotationRequestKey = annotationTimeRange?.startTime && annotationTimeRange.endTime
    ? `${parsedSensorId}:${annotationTimeRange.startTime}:${annotationTimeRange.endTime}`
    : null
  const currentAnnotationRequestResult = annotationRequestKey !== null &&
    annotationRequestResult?.key === annotationRequestKey
    ? annotationRequestResult
    : null
  const annotations = currentAnnotationRequestResult?.annotations ?? []
  const areAnnotationsLoading = annotationRequestKey !== null && currentAnnotationRequestResult === null
  const annotationError = annotationTimeRange && (!annotationTimeRange.startTime || !annotationTimeRange.endTime)
    ? 'Unable to determine the annotation time range.'
    : currentAnnotationRequestResult?.error ?? null
  const isInitialLoading = shouldShowInitialSensorLoading({
    isLocationLoading,
    hasValidSensorId,
    hasCurrentLocation,
    hasLocationError: locationError !== null,
    hasCurrentNoiseResult:
      noiseDataSensorId === parsedSensorId || failedNoiseSensorId === parsedSensorId,
  })
  const hasCurrentNoiseData = noiseDataSensorId === parsedSensorId
  const showCurrentNoiseData = hasCurrentNoiseData && hasValidNoiseRange

  useEffect(() => {
    /**
     * Fetch the sensor location when the component mounts or when the sensorId changes.
     */
    const controller = new AbortController()
    let isCurrentRequest = true

    if (!hasValidSensorId) {
      return () => {
        isCurrentRequest = false
        controller.abort()
      }
    }

    fetchLocation(parsedSensorId, controller.signal)
      .then((loadedLocation) => {
        if (!isCurrentRequest) {
          return
        }

        setLocationResult({
          sensorId: parsedSensorId,
          location: {
            ...loadedLocation,
            active: isLocationActive(loadedLocation.latestTimestamp),
          },
          error: null,
        })
        dispatchNoiseChartRange({
          type: 'initialize',
          range: {
            start: shiftSensorLocalDate(loadedLocation.latestTimestamp, -7),
            end: getSensorLocalDate(loadedLocation.latestTimestamp),
          },
        })
      })
      .catch((loadError: unknown) => {
        if (!isCurrentRequest || (loadError instanceof DOMException && loadError.name === 'AbortError')) {
          return
        }

        setLocationResult({
          sensorId: parsedSensorId,
          location: null,
          error: loadError instanceof Error ? loadError.message : 'Unable to load sensor location.',
        })
      })

    return () => {
      isCurrentRequest = false
      controller.abort()
    }
  }, [hasValidSensorId, parsedSensorId])

  useEffect(() => {
    /**
     * Fetch the sensor noise measurements when the component mounts or 
     * when the sensorId, applied date range, or granularity changes.
     */
    if (!hasValidSensorId || !location || location.id !== parsedSensorId) {
      return
    }

    if (!hasValidNoiseRange) {
      return
    }

    const controller = new AbortController()
    let isCurrentRequest = true
    const start = toSensorLocalTimestamp(appliedNoiseRange.start, '00:00:00', location.latestTimestamp)
    const end = toSensorLocalTimestamp(appliedNoiseRange.end, '23:59:00', location.latestTimestamp)
    const cacheKey = getNoiseRequestKey(parsedSensorId, location.latestTimestamp, granularity, start, end)
    const isDefaultHourlyRange = granularity === 'hourly' &&
      appliedNoiseRange.start === shiftSensorLocalDate(location.latestTimestamp, -7) &&
      appliedNoiseRange.end === getSensorLocalDate(location.latestTimestamp)
    const cachedMeasurements = measurementsCache.current.get(cacheKey)

    if (cachedMeasurements) {
      setMeasurements(cachedMeasurements)
      setChartData(prepareNoiseChartData(cachedMeasurements))
      if (granularity === 'hourly') {
        setHourlyMeasurements(cachedMeasurements)
      }
      if (isDefaultHourlyRange) {
        setProfileMeasurements(cachedMeasurements)
      }
      setIsNoiseRequestLoading(false)
      setNoiseError(null)
      setNoiseDataSensorId(parsedSensorId)
      setFailedNoiseSensorId(null)
      return
    }

    setIsNoiseRequestLoading(true)
    setFailedNoiseSensorId(null)
    setNoiseError(null)

    fetchSensorNoise(parsedSensorId, {
      granularity,
      start,
      end,
      signal: controller.signal,
    })
      .then((loadedMeasurements) => {
        if (isCurrentRequest) {
          measurementsCache.current.set(cacheKey, loadedMeasurements)
          setMeasurements(loadedMeasurements)
          setChartData(prepareNoiseChartData(loadedMeasurements))
          if (granularity === 'hourly') {
            setHourlyMeasurements(loadedMeasurements)
          }
          if (isDefaultHourlyRange) {
            setProfileMeasurements(loadedMeasurements)
          }
          setNoiseDataSensorId(parsedSensorId)
          setFailedNoiseSensorId(null)
          setIsNoiseRequestLoading(false)
        }
      })
      .catch((loadError: unknown) => {
        if (!isCurrentRequest || (loadError instanceof DOMException && loadError.name === 'AbortError')) {
          return
        }

        setFailedNoiseSensorId(parsedSensorId)
        setNoiseError(loadError instanceof Error ? loadError.message : 'Unable to load sensor measurements.')
        setIsNoiseRequestLoading(false)
      })

    return () => {
      isCurrentRequest = false
      controller.abort()
    }
  }, [appliedNoiseRange, granularity, hasValidNoiseRange, hasValidSensorId, location, parsedSensorId])

  useEffect(() => {
    /**
     * Fetch the sensor annotations when the component mounts or 
     * when the sensorId or applied date range changes.
     */
    if (!hasValidSensorId || !location || location.id !== parsedSensorId) {
      return
    }

    if (!hasValidNoiseRange) {
      return
    }

    const { startTime, endTime } = getAnnotationTimeRange(
      appliedNoiseRange.start,
      appliedNoiseRange.end,
      location.latestTimestamp,
    )

    if (!startTime || !endTime) {
      console.error('Unable to determine the annotation time range.')
      return
    }

    const cacheKey = `${parsedSensorId}:${startTime}:${endTime}`
    const controller = new AbortController()
    let isCurrentRequest = true
    const cachedAnnotations = annotationsCache.current.get(cacheKey)
    const annotationRequest = cachedAnnotations
      ? Promise.resolve(cachedAnnotations)
      : fetchSensorAnnotations(parsedSensorId, startTime, endTime, controller.signal)

    annotationRequest
      .then((loadedAnnotations) => {
        if (isCurrentRequest) {
          annotationsCache.current.set(cacheKey, loadedAnnotations)
          setAnnotationRequestResult({ key: cacheKey, annotations: loadedAnnotations, error: null })
        }
      })
      .catch((loadError: unknown) => {
        if (!isCurrentRequest || (loadError instanceof DOMException && loadError.name === 'AbortError')) {
          return
        }

        setAnnotationRequestResult({
          key: cacheKey,
          annotations: null,
          error: loadError instanceof Error ? loadError.message : 'Unable to load annotations.',
        })
        console.error('Failed to load sensor annotations.', loadError)
      })

    return () => {
      isCurrentRequest = false
      controller.abort()
    }
  }, [appliedNoiseRange, hasValidNoiseRange, hasValidSensorId, location, parsedSensorId])

  const latestHourlyMeasurement = [...hourlyMeasurements].sort((first, second) => first.timestamp.localeCompare(second.timestamp)).at(-1)
  const sensorHealth = location && latestHourlyMeasurement
    ? getLocationHealth(location.active, latestHourlyMeasurement.timestamp, latestHourlyMeasurement.mean)
    : null
  const sensorStatusLabel = sensorHealth === 'unhealthy'
    ? 'Over limit'
    : sensorHealth === 'inactive'
      ? 'Inactive'
      : sensorHealth === 'active'
        ? 'Moderate'
        : 'Unknown'
  const profileDateRange = formatProfileDateRange(profileMeasurements)
  const profileDateBounds = getProfileDateRange(profileMeasurements)

  function handleGranularityChange(nextGranularity: NoiseGranularity) {
    if (!isNoiseRangeAllowedForGranularity(selectedNoiseRange, nextGranularity)) {
      setIsRawRangeWarningOpen(true)
      return
    }

    setGranularity(nextGranularity)
  }

  function handleLoadRange() {
    if (!isNoiseRangeAllowedForGranularity(selectedNoiseRange, granularity)) {
      setIsRawRangeWarningOpen(true)
      return
    }

    dispatchNoiseChartRange({ type: 'load' })
  }

  return (
    <main className="sensor-page">
      <header className="sensor-header">
        <a className="sensor-header__brand" href="https://tracket.info/" aria-label="Tracket">
          <img src="/tracket_logo.svg" alt="Tracket" />
        </a>
        <nav className="sensor-header__actions" aria-label="Account links">
          <a href="/locations" target="_blank" rel="noreferrer">
            Locations
          </a>
          <a href="https://opencollective.com/tRacket" target="_blank" rel="noreferrer">
            Donate
          </a>
          <a href="https://tracket.info/sensor/" target="_blank" rel="noreferrer">
            Get Sensor
          </a>
          <a className="sensor-header__login" href="https://manage.tracket.info/" target="_blank" rel="noreferrer">
            Login
          </a>
        </nav>
      </header>

      <section className="sensor-page__content">
        {isInitialLoading && !locationError && <p className="sensor-page__loading" role="status">Loading sensor...</p>}
        {locationError && <p role="alert">{locationError}</p>}
        {!isInitialLoading && !isLocationLoading && !locationError && hasCurrentLocation && location && (
          <>
            {noiseError && <p role="alert">{noiseError}</p>}
            <>
              {hasCurrentNoiseData && (measurements.length > 0 || profileMeasurements.length > 0) && (
                <div className="sensor-insights">
                  <SensorPanel title={`Last hour: ${sensorStatusLabel}`} icon={sensorHealth ? getLocationIcon(sensorHealth) as 'sensors' | 'sensors_off' : 'sensors_off'}>
                    <LatestNoiseReading active={location.active} measurements={hourlyMeasurements} />
                  </SensorPanel>
                  <SensorPanel
                    title={profileDateRange ? `Daily profile: ${profileDateRange}` : 'Daily profile'}
                    icon="show_chart"
                    infoContent={(
                      <>
                        <p>
                          Each hour groups measurements from the most recent seven days by the sensor&apos;s local time. Choose Avg, Min, or Max. The wide bar shows where 90% of selected readings fell, the thin red line marks the full low-to-high range, and the circle marks the mean. A taller red indicator means more day-to-day variation; a shorter one means greater consistency.
                        </p>
                        <p>
                          The shading highlights nighttime. WHO outdoor noise health limits are:
                        </p>
                        <ul>
                          <li><span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.day}</span><span><strong>07:00-23:00:</strong> keep below 55 dB</span></li>
                          <li><span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.night}</span><span><strong>23:00-07:00:</strong> keep below 40 dB</span></li>
                        </ul>
                        <NoiseLimitsLink />
                      </>
                    )}
                  >
                    <HourlyProfile
                      measurements={profileMeasurements}
                      locationLabel={location.label}
                      start={profileDateBounds.start}
                      end={profileDateBounds.end}
                    />
                  </SensorPanel>
                  <SensorPanel title={location.label} icon="location_on">
                    <SensorLocationMap location={location} />
                  </SensorPanel>
                </div>
              )}
              <SensorPanel
                title="Noise history"
                icon="calendar_month"
                infoContent={(
                  <>
                    <p>
                      Explore this sensor&apos;s noise measurements over a selected date range.
                    </p>
                    <p>
                      You can swap between hourly aggregates and the raw measurements - we recommend loading a shorter date range for raw measurements to avoid long load times. Choose both dates, then select Load to update the chart and annotations.
                    </p>
                    <p>
                      The dashed lines mark the WHO outdoor noise health limits. The cards below the chart show the maximum recorded value and the percentage of measurements above each limit:
                    </p>
                    <ul>
                      <li><span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.day}</span><span><strong>07:00-23:00:</strong> keep below 55 dB</span></li>
                      <li><span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.night}</span><span><strong>23:00-07:00:</strong> keep below 40 dB</span></li>
                    </ul>
                    <p>
                      <NoiseLimitsLink />
                    </p>
                  </>
                )}
              >
                <NoiseChart
                  active={location.active}
                  locationLabel={location.label}
                  measurements={showCurrentNoiseData ? measurements : []}
                  chartData={showCurrentNoiseData ? chartData : prepareNoiseChartData([])}
                  granularity={granularity}
                  isLoading={isNoiseLoading}
                  annotations={annotations}
                  areAnnotationsLoading={areAnnotationsLoading}
                  annotationError={annotationError}
                  start={appliedNoiseRange.start}
                  end={appliedNoiseRange.end}
                  selectedStart={selectedNoiseRange.start}
                  selectedEnd={selectedNoiseRange.end}
                  canLoadSelectedRange={hasValidSelectedNoiseRange && (
                    selectedNoiseRange.start !== appliedNoiseRange.start ||
                    selectedNoiseRange.end !== appliedNoiseRange.end
                  )}
                  onStartChange={(value) => dispatchNoiseChartRange({ type: 'select-start', value })}
                  onEndChange={(value) => dispatchNoiseChartRange({ type: 'select-end', value })}
                  onLoadRange={handleLoadRange}
                  onGranularityChange={handleGranularityChange}
                />
              </SensorPanel>
              <EnvironmentalNoiseCard />
            </>
          </>
        )}
      </section>
      <NoiseInfoDialog
        isOpen={isRawRangeWarningOpen}
        onClose={() => setIsRawRangeWarningOpen(false)}
        title="Select a shorter range"
        content={<p>Raw measurements are available for ranges of up to two weeks. Select a shorter date range to switch to raw view.</p>}
      />
    </main>
  )
}

export default SensorPage
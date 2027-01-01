import type { NoiseGranularity } from './sensors.api.ts'

export type NoiseChartDateRange = {
  start: string
  end: string
}

type NoiseChartRangeState = {
  selected: NoiseChartDateRange
  applied: NoiseChartDateRange
}

type NoiseChartRangeAction =
  | { type: 'initialize'; range: NoiseChartDateRange }
  | { type: 'select-start'; value: string }
  | { type: 'select-end'; value: string }
  | { type: 'load' }

const TWO_WEEKS_IN_MILLISECONDS = 14 * 24 * 60 * 60 * 1000

export const initialNoiseChartRangeState: NoiseChartRangeState = {
  selected: { start: '', end: '' },
  applied: { start: '', end: '' },
}

export function isNoiseRangeLongerThanTwoWeeks(range: NoiseChartDateRange): boolean {
  if (!range.start || !range.end) {
    return false
  }

  const startTime = Date.parse(`${range.start}T00:00:00Z`)
  const endTime = Date.parse(`${range.end}T00:00:00Z`)

  return Number.isFinite(startTime) &&
    Number.isFinite(endTime) &&
    endTime - startTime > TWO_WEEKS_IN_MILLISECONDS
}

export function isNoiseRangeAllowedForGranularity(
  range: NoiseChartDateRange,
  granularity: NoiseGranularity,
): boolean {
  return granularity !== 'raw' || !isNoiseRangeLongerThanTwoWeeks(range)
}

export function noiseChartRangeReducer(
  state: NoiseChartRangeState,
  action: NoiseChartRangeAction,
): NoiseChartRangeState {
  switch (action.type) {
    case 'initialize':
      return { selected: action.range, applied: action.range }
    case 'select-start':
      return { ...state, selected: { ...state.selected, start: action.value } }
    case 'select-end':
      return { ...state, selected: { ...state.selected, end: action.value } }
    case 'load':
      if (!state.selected.start || !state.selected.end || state.selected.start > state.selected.end) {
        return state
      }

      return { ...state, applied: state.selected }
  }
}

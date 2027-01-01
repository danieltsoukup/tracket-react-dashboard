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

export const initialNoiseChartRangeState: NoiseChartRangeState = {
  selected: { start: '', end: '' },
  applied: { start: '', end: '' },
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

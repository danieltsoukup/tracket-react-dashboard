import { describe, expect, it } from 'vitest'
import { isPointerOutsideChart } from './chartTooltip.ts'

describe('isPointerOutsideChart', () => {
  it('does not treat a pointer inside the chart as outside', () => {
    const chartTarget = {} as Node
    const chart = { contains: (target: Node) => target === chartTarget }

    expect(isPointerOutsideChart(chart, chartTarget)).toBe(false)
  })

  it('treats a pointer outside the chart as outside', () => {
    const chartTarget = {} as Node
    const outsideTarget = {} as EventTarget
    const chart = { contains: (target: Node) => target === chartTarget }

    expect(isPointerOutsideChart(chart, outsideTarget)).toBe(true)
  })
})

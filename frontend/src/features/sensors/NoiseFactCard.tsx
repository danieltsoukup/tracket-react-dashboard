import type { ReactNode } from 'react'

export function NoiseFactCard({ value, description }: { value: ReactNode; description: string }) {
  return (
    <div className="noise-chart-fact">
      <div className="noise-chart-fact__value">{value}</div>
      <p className="noise-chart-fact__description">{description}</p>
    </div>
  )
}

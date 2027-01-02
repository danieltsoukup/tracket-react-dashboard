import { SensorPanel } from './SensorPanel.tsx'
import { NoiseFactCard } from './NoiseFactCard.tsx'
import { WHOReference } from '../infoModal.tsx'
import {
  environmentalNoiseFacts,
  environmentalNoiseReferences,
} from './environmentalNoise.ts'

export function EnvironmentalNoiseCard() {
  return (
    <SensorPanel title="Impacts of environmental noise" icon="volume_up">
      <div className="environmental-noise">
        <p className="environmental-noise__intro">
          Environmental noise from roads, railways, aircraft and building sites can cause annoyance and sleep disturbance, and increase the risk of heart disease, hypertension, hearing impairment, tinnitus and cognitive impairment. Research also indicates possible effects on birth outcomes and mental health.
        </p>
        <div className="noise-chart-facts environmental-noise__facts" aria-label="Environmental noise statistics">
          {environmentalNoiseFacts.map((fact) => (
            <NoiseFactCard
              key={fact.value}
              value={fact.value}
              description={fact.description}
            />
          ))}
        </div>
        <div className="environmental-noise__references" aria-label="Environmental noise references">
          <WHOReference />
          <a
            className="noise-info-modal__reference"
            href={environmentalNoiseReferences[1].href}
            target="_blank"
            rel="noreferrer"
          >
            2. {environmentalNoiseReferences[1].label}.
          </a>
        </div>
      </div>
    </SensorPanel>
  )
}

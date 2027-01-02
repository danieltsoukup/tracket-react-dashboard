import { useId, useState } from 'react'
import { SensorPanel } from './SensorPanel.tsx'
import { NoiseFactCard } from './NoiseFactCard.tsx'
import { dayNightIcons } from '../config.ts'
import {
  environmentalNoiseFacts,
  environmentalNoiseImpacts,
  environmentalNoiseReferences,
} from './environmentalNoise.ts'

export function EnvironmentalNoiseCard() {
  const [isExpanded, setIsExpanded] = useState(false)
  const detailsId = useId()

  return (
    <SensorPanel
      title="Environmental noise and your health"
      icon="volume_up"
      className="environmental-noise-card"
    >
      <div className="environmental-noise">
        <div className="environmental-noise__overview">
          <div className="environmental-noise__intro-box environmental-noise__box">
            <p className="environmental-noise__intro">
              Environmental noise from roads, railways, aircraft and building sites can cause annoyance and sleep disturbance, and increase the risk of heart disease, hypertension, hearing impairment, tinnitus and cognitive impairment. Research also indicates possible effects on birth outcomes and mental health.
            </p>
            <div className="noise-chart-toggle environmental-noise__toggle">
              <button
                className={`noise-chart-toggle__option${isExpanded ? ' noise-chart-toggle__option--active' : ''}`}
                type="button"
                aria-expanded={isExpanded}
                aria-controls={detailsId}
                onClick={() => setIsExpanded((expanded) => !expanded)}
              >
                {isExpanded ? 'Collapse' : 'Learn more'}
              </button>
            </div>
          </div>
          <div className="environmental-noise__limits environmental-noise__box">
            <h3 className="environmental-noise__limits-title environmental-noise__impact-card-title noise-chart-fact__value">
              How loud is too loud?
            </h3>
            <p>The WHO sets the outdoor noise health limits as</p>
            <ul>
              <li>
                <span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.day}</span>
                <span><strong>07:00-23:00:</strong> keep below 55 dB</span>
              </li>
              <li>
                <span className="material-symbols-outlined" aria-hidden="true">{dayNightIcons.night}</span>
                <span><strong>23:00-07:00:</strong> keep below 40 dB</span>
              </li>
            </ul>
          </div>
        </div>
        <div
          id={detailsId}
          className="environmental-noise__details"
          hidden={!isExpanded}
        >
          <div className="noise-chart-facts environmental-noise__facts" aria-label="Environmental noise statistics">
            {environmentalNoiseFacts.map((fact) => (
              <NoiseFactCard
                key={fact.value}
                value={fact.value}
                description={fact.description}
              />
            ))}
          </div>
          <div className="environmental-noise__impacts" aria-label="Health effects of noise">
            {environmentalNoiseImpacts.map((impact) => (
              <EnvironmentalNoiseImpactCard key={impact.title} impact={impact} />
            ))}
          </div>
          <div className="environmental-noise__references" aria-label="Environmental noise references">
            {environmentalNoiseReferences.map((reference, index) => (
              <a
                className="noise-info-modal__reference"
                key={reference.href}
                href={reference.href}
                target="_blank"
                rel="noreferrer"
              >
                <span className="material-symbols-outlined" aria-hidden="true">open_in_new</span>
                {index + 1}. {reference.label}.
              </a>
            ))}
          </div>
        </div>
      </div>
    </SensorPanel>
  )
}

function EnvironmentalNoiseImpactCard({
  impact,
}: {
  impact: (typeof environmentalNoiseImpacts)[number]
}) {
  const [isFlipped, setIsFlipped] = useState(false)
  const descriptionId = useId()

  return (
    <button
      className={`environmental-noise__impact-card${isFlipped ? ' environmental-noise__impact-card--flipped' : ''}`}
      type="button"
      aria-label={impact.title}
      aria-expanded={isFlipped}
      aria-describedby={isFlipped ? descriptionId : undefined}
      onClick={() => setIsFlipped((flipped) => !flipped)}
    >
      <span className="environmental-noise__impact-card-inner">
        <span className="environmental-noise__impact-card-face environmental-noise__impact-card-front" aria-hidden={isFlipped}>
          <span className="environmental-noise__impact-card-title noise-chart-fact__value">{impact.title}</span>
          <span className="environmental-noise__impact-card-icon material-symbols-outlined" aria-hidden="true">
            {impact.icon}
          </span>
        </span>
        <span
          className="environmental-noise__impact-card-face environmental-noise__impact-card-back"
          id={descriptionId}
          aria-hidden={!isFlipped}
        >
          {impact.description}
        </span>
      </span>
    </button>
  )
}

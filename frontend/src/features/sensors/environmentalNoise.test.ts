import { describe, expect, it } from 'vitest'
import {
  environmentalNoiseFacts,
  environmentalNoiseReferences,
} from './environmentalNoise.ts'

describe('environmental noise information', () => {
  it('provides four facts for the environmental noise impact card', () => {
    expect(environmentalNoiseFacts).toHaveLength(4)
    expect(environmentalNoiseFacts.map((fact) => fact.value)).toEqual([
      '1 million',
      '32%',
      '55 dB',
      '40 dB',
    ])
  })

  it('links to the WHO night noise and environmental noise guidance', () => {
    expect(environmentalNoiseReferences).toEqual([
      {
        label: 'WHO night noise guidelines',
        href: 'https://www.who.int/europe/publications/i/item/9789289041737',
      },
      {
        label: 'WHO guidance on environmental noise',
        href: 'https://www.who.int/tools/compendium-on-health-and-environment/environmental-noise',
      },
    ])
  })
})

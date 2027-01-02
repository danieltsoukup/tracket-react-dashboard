import { describe, expect, it } from 'vitest'
import {
  environmentalNoiseFacts,
  environmentalNoiseReferences,
} from './environmentalNoise.ts'

describe('environmental noise information', () => {
  it('provides non-limit facts for the environmental noise impact card', () => {
    expect(environmentalNoiseFacts).toHaveLength(4)
    expect(environmentalNoiseFacts.map((fact) => fact.value)).toEqual([
      '1 million',
      '32%',
      '48 000',
      '12 000',
    ])
  })

  it('links to WHO and EEA environmental noise references', () => {
    expect(environmentalNoiseReferences).toEqual([
      {
        label: 'WHO night noise guidelines',
        href: 'https://www.who.int/europe/publications/i/item/9789289041737',
      },
      {
        label: 'WHO guidance on environmental noise',
        href: 'https://www.who.int/tools/compendium-on-health-and-environment/environmental-noise',
      },
      {
        label: 'Environmental noise in Europe',
        href: 'https://www.eea.europa.eu/en/analysis/publications/environmental-noise-in-europe',
      },
    ])
  })
})

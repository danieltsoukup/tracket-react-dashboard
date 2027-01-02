import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const vercelConfig = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const contentSecurityPolicy = vercelConfig.headers[0].headers.find(
  (header) => header.key === 'Content-Security-Policy',
).value

describe('deployment content security policy', () => {
  it('allows Plotly image exports created from blob URLs', () => {
    const imageSourceDirective = contentSecurityPolicy
      .split('; ')
      .find((directive) => directive.startsWith('img-src '))

    expect(imageSourceDirective?.split(' ')).toContain('blob:')
  })
})

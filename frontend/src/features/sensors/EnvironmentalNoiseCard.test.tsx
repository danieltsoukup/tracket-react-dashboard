import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EnvironmentalNoiseCard } from './EnvironmentalNoiseCard.tsx'

function renderEnvironmentalNoiseCard() {
  return renderToStaticMarkup(createElement(EnvironmentalNoiseCard))
}

describe('EnvironmentalNoiseCard', () => {
  it('renders the intro and a separate title for the WHO limits', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect([...markup.matchAll(/class="[^"]*\benvironmental-noise__box\b[^"]*"/g)]).toHaveLength(2)
    expect(markup).toContain('id="environmental-noise-limits"')
    expect(markup).toContain('How loud is too loud?')
    expect(markup).toContain('The WHO sets the outdoor noise health limits as')
    expect(markup).toMatch(/<h3 class="[^"]*\benvironmental-noise__limits-title\b[^"]*">How loud is too loud\?<\/h3>/)
  })

  it('keeps facts and flip cards collapsed behind an accessible Show More button', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect(markup).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-controls="[^"]+"[^>]*>Show More<\/button>/)
    expect(markup).toMatch(/class="environmental-noise__intro-box environmental-noise__box">[\s\S]*?<button class="noise-chart-toggle__option" type="button" aria-expanded="false"/)
    expect(markup).toMatch(/<div id="[^"]+" class="environmental-noise__details" hidden="">/)
  })

  it('renders the two new environmental noise facts', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect(markup).toContain('48,000')
    expect(markup).toContain('12,000')
    expect([...markup.matchAll(/class="noise-chart-fact"/g)]).toHaveLength(4)
  })

  it('keeps reference links outside the collapsed details section', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect(markup).toMatch(/class="environmental-noise__details" hidden="">[\s\S]*?<\/div><\/div><div class="environmental-noise__references"/)
  })

  it('renders four collapsed, clickable health-impact cards with icons and summaries', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect([...markup.matchAll(/class="environmental-noise__impact-card"[^>]*aria-expanded="false"/g)]).toHaveLength(4)
    expect(markup).toContain('Annoyance')
    expect(markup).toContain('sentiment_dissatisfied')
    expect(markup).toContain('Sleep disturbance')
    expect(markup).toContain('bedtime')
    expect(markup).toContain('Cardiovascular and metabolic effects')
    expect(markup).toContain('ecg_heart')
    expect(markup).toContain('Cognitive development in children')
    expect(markup).toContain('psychology')
    expect(markup).toContain('long-term exposure can increase the risk of heart disease')
    expect(markup).toContain('Noise can fragment sleep and affect alertness, memory and health')
    expect(markup).toContain('contribute to chronic disease and early death')
    expect(markup).toContain('affect children&#x27;s reading, memory, behavior and school performance')
    expect(markup).toContain('Responses also depend on context, situation and personal factors')
    expect(markup).toContain('Restricted sleep can affect glucose and appetite regulation')
    expect(markup).toContain('Noise-related sleep loss can further compound these effects')
    expect(markup).toContain('Night-time noise at home can leave children tired, low in mood')
  })

  it('styles health-impact titles like fact-card headings', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect([...markup.matchAll(/class="environmental-noise__impact-card-title noise-chart-fact__value"/g)]).toHaveLength(4)
  })

  it('renders each reference on its own link with an external-link icon', () => {
    const markup = renderEnvironmentalNoiseCard()

    expect([...markup.matchAll(/class="noise-info-modal__reference"/g)]).toHaveLength(3)
    expect([...markup.matchAll(/>open_in_new<\/span>/g)]).toHaveLength(3)
    expect(markup).toContain('https://www.eea.europa.eu/en/analysis/publications/environmental-noise-in-europe')
  })
})

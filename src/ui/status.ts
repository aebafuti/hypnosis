import { balance } from '../core/balance'
import { ui } from '../core/text'
import layout from '../data/layout.json'
import { el, place } from './dom'

class Gauge {
  readonly element: HTMLElement
  private bar = el('div', { class: 'gauge-bar' })
  private track: HTMLElement
  /** 読み上げは track の aria-valuenow に任せる */
  private value = el('span', { class: 'gauge-value', attrs: { 'aria-hidden': 'true' } })

  constructor(kind: 'depth' | 'alert', label: string) {
    this.track = el('div', {
      class: 'gauge-track',
      children: [this.bar],
      attrs: { role: 'meter', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(balance.max) },
    })
    this.element = el('div', {
      class: `gauge gauge-${kind}`,
      children: [el('span', { class: 'gauge-label', text: label }), this.track, this.value],
    })
    this.set(0)
  }

  set(value: number): void {
    this.bar.style.width = `${(value / balance.max) * 100}%`
    this.track.setAttribute('aria-valuenow', String(value))
    this.value.textContent = String(value)
  }

  showChange(change: number): void {
    if (change === 0) return
    const text = `${change > 0 ? '＋' : '−'}${Math.abs(change)}`
    const label = el('span', { class: 'gauge-change', text })
    label.addEventListener('animationend', () => label.remove())
    this.element.querySelector('.gauge-change')?.remove()
    this.element.append(label)
  }
}

export class StatusPanel {
  readonly element: HTMLElement
  readonly depth = new Gauge('depth', ui.status.depth)
  readonly alert = new Gauge('alert', ui.status.alert)
  private turns = el('span', { class: 'turns-value' })

  constructor() {
    this.element = el('div', {
      class: 'panel status',
      children: [
        el('div', { class: 'gauges', children: [this.depth.element, this.alert.element] }),
        el('div', { class: 'turns', children: [el('span', { class: 'turns-label', text: ui.status.turns }), this.turns] }),
      ],
    })
    place(this.element, layout.status)
  }

  setTurns(turns: number): void {
    this.turns.textContent = String(turns)
  }
}

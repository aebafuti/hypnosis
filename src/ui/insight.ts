import type { Behavior } from '../core/balance'
import { ui } from '../core/text'
import layout from '../data/layout.json'
import { el, place, replay } from './dom'

/** 観察でわかった、相手の行動と内心 */
export class InsightPanel {
  readonly element = el('div', { class: 'panel insight', attrs: { role: 'status' } })

  constructor() {
    place(this.element, layout.insight)
    this.hide()
  }

  show(behavior: Behavior, inner: string): void {
    const { name, effect } = ui.behaviors[behavior]
    this.element.replaceChildren(
      el('p', {
        class: 'note-title',
        children: [
          el('small', { text: ui.game.insight }),
          name,
          el('span', { class: 'insight-inner', text: inner }),
        ],
      }),
      el('p', { class: 'insight-effect', text: effect }),
    )
    this.element.hidden = false
    replay(this.element, 'pop')
  }

  hide(): void {
    this.element.hidden = true
  }
}

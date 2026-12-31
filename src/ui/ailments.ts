import { AILMENTS } from '../core/balance'
import type { GameState } from '../core/rules'
import { boostText, fill, ui } from '../core/text'
import layout from '../data/layout.json'
import { el, icon, place } from './dom'

type AilmentState = Pick<GameState, 'balance' | 'ailments' | 'boost'>

interface Item {
  id: string
  good: boolean
  badge: string
  name: string
  turns: string
  effect: string
}

const turnsText = (turns: number) => fill(ui.game.ailmentTurns, { turns })

function itemsOf({ balance, ailments, boost }: AilmentState): Item[] {
  const items = AILMENTS.flatMap((id): Item[] => {
    const turns = ailments[id]
    if (!turns) return []
    const { good, minDepth } = balance.ailments[id]
    // 深度で決まるものは、残りターンを数えない
    const lasting = minDepth === undefined ? { badge: String(turns), turns: turnsText(turns) } : { badge: '', turns: fill(ui.game.ailmentDepth, { depth: minDepth }) }
    return [{ id, good, ...lasting, ...ui.ailments[id] }]
  })
  // 観察の強化は次のコマンドで必ず消えるため、残りは常に1ターン
  const boosted = boostText(boost)
  if (boosted) items.push({ id: 'boost', good: true, turns: turnsText(1), ...boosted })
  return items
}

/** 発生中の状態異常と、観察による強化。タップすると説明を開く */
export class AilmentList {
  readonly element = el('div', { class: 'ailments' })
  private note = el('div', { class: 'panel ailment-note', attrs: { role: 'status' } })
  private opened: string | null = null

  constructor() {
    place(this.element, layout.ailments)
  }

  set(state: AilmentState): void {
    this.close()
    const buttons = itemsOf(state).map((item) => {
      const button = el('button', {
        class: `ailment ${item.good ? 'good' : 'bad'} ${item.id}`,
        children: [icon(item.id), ...(item.badge ? [el('span', { class: 'ailment-turns', text: item.badge })] : [])],
        attrs: { type: 'button', 'aria-label': `${item.name} ${item.turns}` },
      })
      button.addEventListener('click', () => (this.opened === item.id ? this.close() : this.open(item)))
      return button
    })
    this.element.replaceChildren(...buttons, this.note)
  }

  close(): void {
    this.opened = null
    this.note.hidden = true
  }

  private open({ id, name, turns, effect }: Item): void {
    this.opened = id
    this.note.hidden = false
    this.note.replaceChildren(
      el('p', { class: 'note-title', children: [name, el('small', { text: turns })] }),
      el('p', { text: effect }),
    )
  }
}

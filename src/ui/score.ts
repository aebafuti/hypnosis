import { ui } from '../core/text'
import { el } from './dom'

export interface Score {
  depth: number
  alert: number
  turnsLeft: number
}

/** クリア画面と失敗画面に出す、最終的な数値 */
export function scoreList({ depth, alert, turnsLeft }: Score): HTMLElement {
  const rows: [string, number][] = [
    [ui.status.depth, depth],
    [ui.status.alert, alert],
    [ui.result.turns, turnsLeft],
  ]
  return el('dl', {
    class: 'score',
    children: rows.flatMap(([label, value]) => [el('dt', { text: label }), el('dd', { text: String(value) })]),
  })
}

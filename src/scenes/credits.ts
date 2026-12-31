import { ui } from '../core/text'
import { el } from '../ui/dom'
import { pageScene } from './page'
import type { Navigation, Scene } from './scene'

export function creditsScene(go: Navigation): Scene {
  const items = ui.credits.items.flatMap(({ label, value }) => [el('dt', { text: label }), el('dd', { text: value })])
  return pageScene(go, ui.credits.title, [el('dl', { class: 'credits-list', children: items })])
}

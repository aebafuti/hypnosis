import { ui } from '../core/text'
import { menuButton } from '../ui/button'
import { el } from '../ui/dom'
import type { Navigation, Scene } from './scene'

export function creditsScene(go: Navigation): Scene {
  const items = ui.credits.items.flatMap(({ label, value }) => [el('dt', { text: label }), el('dd', { text: value })])
  const element = el('main', {
    class: 'scene page-scene',
    children: [
      el('div', {
        class: 'panel page',
        children: [
          el('h1', { text: ui.credits.title }),
          el('dl', { class: 'credits-list', children: items }),
        ],
      }),
      menuButton(ui.common.back, go.title),
    ],
  })
  return { element }
}

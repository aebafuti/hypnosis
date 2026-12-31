import { COMMANDS } from '../core/balance'
import { ui } from '../core/text'
import { menuButton } from '../ui/button'
import { el, icon } from '../ui/dom'
import type { Navigation, Scene } from './scene'

export function helpScene(go: Navigation): Scene {
  const commands = COMMANDS.map((id) =>
    el('li', {
      children: [
        icon(id),
        el('div', { children: [el('h2', { text: ui.commands[id] }), el('p', { text: ui.help.commands[id] })] }),
      ],
    }),
  )
  const element = el('main', {
    class: 'scene page-scene',
    children: [
      el('div', {
        class: 'panel page',
        children: [
          el('h1', { text: ui.help.title }),
          el('p', { text: ui.help.goal }),
          el('ul', { class: 'help-commands', children: commands }),
          el('ul', { class: 'help-tips', children: ui.help.tips.map((text) => el('li', { text })) }),
        ],
      }),
      menuButton(ui.common.back, go.title),
    ],
  })
  return { element }
}

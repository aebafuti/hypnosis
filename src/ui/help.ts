import { sound } from '../audio/sound'
import { COMMANDS } from '../core/balance'
import { ui } from '../core/text'
import layout from '../data/layout.json'
import { el, icon, place } from './dom'
import { openWindow } from './window'

/** 右上に置く、遊び方を開くボタン */
export function createHelpButton(onClick: () => void): HTMLButtonElement {
  const button = el('button', {
    class: 'panel corner-button',
    children: [icon('help')],
    attrs: { type: 'button', 'aria-label': ui.help.title },
  })
  place(button, layout.help)
  button.addEventListener('click', () => {
    sound.playSe('se_tap')
    onClick()
  })
  return button
}

/** 遊び方の本文 */
export function helpContent(): HTMLElement[] {
  const commands = COMMANDS.map((id) =>
    el('li', {
      children: [
        icon(id),
        el('div', { children: [el('h2', { text: ui.commands[id] }), el('p', { text: ui.help.commands[id] })] }),
      ],
    }),
  )
  return [
    el('p', { text: ui.help.goal }),
    el('ul', { class: 'help-commands', children: commands }),
    el('ul', { class: 'help-tips', children: ui.help.tips.map((text) => el('li', { text })) }),
  ]
}

/** 今の画面に、遊び方を重ねて表示する */
export const openHelp = (parent: HTMLElement) => openWindow(parent, ui.help.title, helpContent())

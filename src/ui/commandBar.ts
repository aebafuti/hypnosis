import type { Command } from '../core/balance'
import { ui } from '../core/text'
import layout from '../data/layout.json'
import { el, icon, place } from './dom'

export class CommandBar {
  readonly element = el('div', { class: 'commands' })
  private buttons = new Map<Command, HTMLButtonElement>()

  constructor(onSelect: (command: Command) => void) {
    for (const rect of layout.commands) {
      const id = rect.id as Command
      const button = el('button', {
        class: 'panel command',
        children: [icon(id), el('span', { text: ui.commands[id] })],
        attrs: { type: 'button' },
      })
      place(button, rect)
      button.addEventListener('click', () => onSelect(id))
      this.buttons.set(id, button)
      this.element.append(button)
    }
  }

  /** disabled にするとタップでの早送りも効かなくなるため、見た目と読み上げだけ変える */
  setEnabled(enabled: boolean): void {
    for (const button of this.buttons.values()) button.setAttribute('aria-disabled', String(!enabled))
  }

  setAdvice(command: Command | null): void {
    for (const [id, button] of this.buttons) button.classList.toggle('advised', id === command)
  }
}

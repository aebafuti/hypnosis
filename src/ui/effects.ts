import type { Command } from '../core/balance'
import { el, icon, replay } from './dom'

const removeAfterAnimation = (element: HTMLElement) =>
  element.addEventListener('animationend', (event) => {
    if (event.target === element) element.remove()
  })

/** 選んだコマンドのアイコンを大きく表示する */
export function flashCommand(parent: HTMLElement, command: Command): void {
  const flash = icon(command, `command-flash flash-${command}`)
  removeAfterAnimation(flash)
  parent.append(flash)
}

/** 背景も含めて、画面全体を揺らす */
export function shakeScreen(): void {
  replay(document.querySelector<HTMLElement>('#stage')!, 'quake')
}

/** 画面全体を一度だけ白く光らせる */
export function flashScreen(parent: HTMLElement): void {
  const flash = el('div', { class: 'screen-flash' })
  removeAfterAnimation(flash)
  parent.append(flash)
}

export function toast(parent: HTMLElement, text: string, good: boolean): void {
  const element = el('div', { class: `toast ${good ? 'good' : 'bad'}`, text })
  parent.querySelector('.toast')?.remove()
  removeAfterAnimation(element)
  parent.append(element)
}

/** ❤を下から上へ舞わせる */
export function heartShower(count = 26): HTMLElement {
  const hearts = Array.from({ length: count }, () => {
    const heart = icon('heart', 'heart')
    const size = 44 + Math.random() * 84
    heart.style.width = `${size}px`
    heart.style.left = `${Math.random() * 1080 - size / 2}px`
    heart.style.opacity = String(0.55 + Math.random() * 0.45)
    heart.style.animationDuration = `${5 + Math.random() * 4}s, ${1.6 + Math.random() * 1.6}s`
    heart.style.animationDelay = `${Math.random() * 5}s, 0s`
    return heart
  })
  return el('div', { class: 'hearts', children: hearts })
}

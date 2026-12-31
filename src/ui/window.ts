import { sound } from '../audio/sound'
import { ui } from '../core/text'
import { menuButton } from './button'
import { el } from './dom'

/** 見出しと本文を載せた枠 */
export const windowPanel = (title: string, content: HTMLElement[]) =>
  el('div', { class: 'panel page', children: [el('h1', { text: title }), ...content] })

/** inside の外のクリックか、Escapeで onDismiss を呼ぶ。戻り値の関数で受け取りをやめる */
export function listenDismiss(inside: HTMLElement[], onDismiss: () => void): () => void {
  const listeners = new AbortController()
  // PCでは画面の左右に余白ができるため、そこも含めて受け取る。captureにして、開くときのクリックには反応させない
  const options = { capture: true, signal: listeners.signal }
  document.addEventListener(
    'click',
    (event) => {
      if (inside.some((element) => element.contains(event.target as Node))) return
      sound.playSe('se_tap')
      onDismiss()
    },
    options,
  )
  document.addEventListener('keydown', (event) => event.key === 'Escape' && onDismiss(), options)
  return () => listeners.abort()
}

/** 今の画面を残したまま、上にウインドウを重ねる */
export function openWindow(parent: HTMLElement, title: string, content: HTMLElement[]): void {
  const opener = document.activeElement
  // 開いている間は、後ろにあるものを操作できなくする
  const behind = [...parent.children].filter((child) => child instanceof HTMLElement)

  const close = () => {
    stopListening()
    overlay.remove()
    for (const child of behind) child.inert = false
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
  }
  const panel = windowPanel(title, content)
  const closeButton = menuButton(ui.common.close, close)
  const overlay = el('div', {
    class: 'window-overlay',
    children: [panel, closeButton],
    attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
  })
  const stopListening = listenDismiss([panel, closeButton], close)

  for (const child of behind) child.inert = true
  parent.append(overlay)
  closeButton.focus({ preventScroll: true })
}

import { assetUrl } from '../core/assets'

interface Options {
  class?: string
  text?: string
  children?: (Node | string)[]
  attrs?: Record<string, string>
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, options: Options = {}): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  if (options.class) element.className = options.class
  if (options.text !== undefined) element.textContent = options.text
  for (const [name, value] of Object.entries(options.attrs ?? {})) element.setAttribute(name, value)
  element.append(...(options.children ?? []))
  return element
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export function place(element: HTMLElement, rect: Rect): void {
  element.style.left = `${rect.x}px`
  element.style.top = `${rect.y}px`
  element.style.width = `${rect.width}px`
  element.style.height = `${rect.height}px`
}

export function image(path: string, className: string): HTMLImageElement {
  const element = el('img', { class: className, attrs: { alt: '', draggable: 'false' } })
  element.src = assetUrl(path)
  return element
}

export const icon = (name: string, className = 'icon') => image(`images/icons/icon_${name}.png`, className)

/** 付け直して、CSSアニメーションを最初から再生する */
export function replay(element: HTMLElement, className: string): void {
  element.classList.remove(className)
  void element.offsetWidth
  element.classList.add(className)
}

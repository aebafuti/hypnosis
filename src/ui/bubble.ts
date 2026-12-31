import layout from '../data/layout.json'
import { el, replay } from './dom'

/** ❤だけを赤字にする */
const withRedHearts = (text: string): (Node | string)[] =>
  text.split(/(❤\uFE0F?)/).map((part) => (part.startsWith('❤') ? el('span', { class: 'bubble-heart', text: part }) : part))

/** 台詞の長さに合わせて、右上を基点に左と下へ伸びる吹き出し */
export class Bubble {
  readonly element: HTMLElement
  private text = el('p', { class: 'bubble-text', attrs: { 'aria-live': 'polite' } })

  constructor() {
    const { right, y, tail } = layout.bubble
    this.element = el('div', { class: 'bubble', children: [this.text] })
    this.element.insertAdjacentHTML(
      'beforeend',
      `<svg class="bubble-tail" style="right:${-tail.x - 52}px;top:${tail.y}px" width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
        <path d="M24 49Q21 27 2 3Q33 20 50 49" /><path class="bubble-joint" d="M26 47H46L48 52H26.5Z" /></svg>`,
    )
    this.element.style.right = `${layout.canvas.width - right}px`
    this.element.style.top = `${y}px`
    this.hide()
  }

  say(text: string): void {
    this.text.replaceChildren(...withRedHearts(text))
    this.element.hidden = false
    this.fitWidth()
    replay(this.element, 'pop')
  }

  /** 折り返した台詞は枠が最大幅のままになるため、最も長い行に合わせて縮める */
  private fitWidth(): void {
    this.text.style.width = ''
    this.element.classList.remove('pop')
    const range = document.createRange()
    range.selectNodeContents(this.text)
    const box = this.text.getBoundingClientRect()
    if (box.width === 0) return
    // 画面に合わせた拡縮の影響を取り除く
    const scale = box.width / this.text.offsetWidth
    // ❤の前後で矩形が分かれるため、幅ではなく左端からの距離で比べる
    const widest = Math.max(...[...range.getClientRects()].map((rect) => rect.right - box.left))
    this.text.style.width = `${Math.ceil(widest / scale) + 1}px`
  }

  hide(): void {
    this.element.hidden = true
  }
}

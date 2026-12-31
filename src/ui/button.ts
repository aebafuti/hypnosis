import { sound } from '../audio/sound'
import { el } from './dom'

/** タイトルや結果画面で使う、文字だけのボタン */
export function menuButton(label: string, onClick: () => void, className = ''): HTMLButtonElement {
  const button = el('button', { class: `panel menu-button ${className}`, text: label, attrs: { type: 'button' } })
  button.addEventListener('click', () => {
    sound.playSe('se_tap')
    onClick()
  })
  return button
}

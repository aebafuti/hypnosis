import { sound } from '../audio/sound'
import { assetUrl } from '../core/assets'
import { ui } from '../core/text'
import layout from '../data/layout.json'
import { el, icon, place } from './dom'

export function createSoundButton(): HTMLButtonElement {
  const picture = icon('sound_on')
  const button = el('button', { class: 'panel corner-button', children: [picture], attrs: { type: 'button' } })
  place(button, layout.sound)

  const update = () => {
    picture.src = assetUrl(`images/icons/icon_sound_${sound.enabled ? 'on' : 'off'}.png`)
    button.classList.toggle('primary', sound.enabled)
    button.setAttribute('aria-label', sound.enabled ? ui.common.soundOn : ui.common.soundOff)
  }
  button.addEventListener('click', () => {
    sound.toggle()
    sound.playSe('se_tap')
    update()
  })
  update()
  return button
}

import { sound } from '../audio/sound'
import { assetUrl } from '../core/assets'
import { CHARACTER_ICONS, CHARACTERS, type CharacterId } from '../core/character'
import { isCleared, isUnlocked } from '../core/progress'
import { fill, ui } from '../core/text'
import layout from '../data/layout.json'
import { el, place } from './dom'

/** スプライトシートの1コマ。左から番号順に並んでいる */
function characterIcon(id: CharacterId): HTMLElement {
  const icon = el('span', { class: 'character-icon' })
  icon.style.backgroundImage = `url("${assetUrl(CHARACTER_ICONS)}")`
  icon.style.backgroundPosition = `${-(Number(id) - 1) * layout.characterIcon}px 0`
  return icon
}

/** タイトルの左上に並べる、選べるキャラクターのアイコン。押すと相手を切り替える。未クリアの相手は灰色にする */
export function createCharacterSelect(selected: CharacterId, onSelect: (id: CharacterId) => void): HTMLElement {
  const characters = CHARACTERS.filter(isUnlocked)
  const buttons = characters.map((id) => {
    const cleared = isCleared(id)
    const button = el('button', {
      class: `panel character-button ${cleared ? '' : 'uncleared'}`,
      children: [characterIcon(id)],
      attrs: { type: 'button', 'aria-label': fill(cleared ? ui.title.character : ui.title.uncleared, { id }) },
    })
    button.addEventListener('click', () => {
      if (id === selected) return
      sound.playSe('se_tap')
      // 画像を読み込んでいる間も、押したことがわかるように先に光らせる
      selected = id
      update()
      onSelect(id)
    })
    return button
  })
  const update = () => buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(characters[i] === selected)))
  update()

  const element = el('div', { class: 'character-select', children: buttons })
  place(element, layout.characterSelect)
  return element
}

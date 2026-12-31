import { sound } from '../audio/sound'
import type { CharacterId } from '../core/character'
import { canSelectCharacter } from '../core/progress'
import { ui } from '../core/text'
import { menuButton } from '../ui/button'
import { Character } from '../ui/character'
import { createCharacterSelect } from '../ui/characterSelect'
import { el } from '../ui/dom'
import { createHelpButton } from '../ui/help'
import { createSoundButton } from '../ui/soundButton'
import type { Navigation, Scene } from './scene'

export function titleScene(go: Navigation, characterId: CharacterId): Scene {
  // 画像の読み込み中に「はじめる」を押しても、選んだ相手と対局する
  let selected = characterId
  const start = () => {
    sound.playBgm()
    go.game(selected)
  }
  const select = (id: CharacterId) => {
    selected = id
    go.title(id)
  }
  const element = el('main', {
    class: 'scene title-scene',
    children: [
      new Character(characterId).element,
      el('div', { class: 'title-shade' }),
      el('div', {
        class: 'title-menu',
        children: [
          el('h1', { text: ui.title.name }),
          el('p', { class: 'title-lead', text: ui.title.lead }),
          menuButton(ui.title.start, start, 'primary'),
          el('div', {
            class: 'menu-row',
            children: [menuButton(ui.title.help, go.help), menuButton(ui.title.credits, go.credits)],
          }),
        ],
      }),
      ...(canSelectCharacter() ? [createCharacterSelect(characterId, select)] : []),
      createSoundButton(),
      createHelpButton(go.help),
    ],
  })
  return { element }
}

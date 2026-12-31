import { ui } from '../core/text'
import { menuButton } from '../ui/button'
import { el } from '../ui/dom'
import { scoreList } from '../ui/score'
import type { GameResult, Navigation, Scene } from './scene'

/** 失敗したときの結果画面 */
export function resultScene(go: Navigation, { characterId, outcome, ...score }: GameResult): Scene {
  const { title, message } = ui.result[outcome]

  const element = el('main', {
    class: 'scene result-scene',
    children: [
      el('div', {
        class: 'panel result-panel',
        children: [
          el('h1', { text: title }),
          el('p', { text: message }),
          scoreList(score),
        ],
      }),
      el('div', {
        class: 'menu-row',
        children: [menuButton(ui.result.retry, () => go.game(characterId), 'primary'), menuButton(ui.common.back, go.title)],
      }),
    ],
  })
  return { element }
}

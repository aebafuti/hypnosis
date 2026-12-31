import ui from '../data/text/ui.json'
import type { Behavior } from './balance'
import { dialogues, type CharacterId, type Line } from './character'
import type { Random } from './rules'

export { ui }

/** ゲームで使うすべての文字 */
export const allText = JSON.stringify([ui, dialogues])

/** 観察による強化の説明。強化されていなければ undefined */
export function boostText(boost: number) {
  const texts: Record<string, { name: string; badge: string; effect: string }> = ui.boosts
  return texts[boost]
}

/** 勝利したときの台詞 */
export function pickWinLine(character: CharacterId, random: Random = Math.random): Line {
  const lines = dialogues[character].win
  return lines[Math.floor(random() * lines.length)]!
}

/** 台詞を選ぶ関数を作る。同じ行動で前回と同じ台詞は続けて選ばない */
export function createLinePicker(character: CharacterId, random: Random = Math.random): (behavior: Behavior) => Line {
  const last = new Map<Behavior, string>()
  return (behavior) => {
    const lines = dialogues[character].lines[behavior]!
    const choices = lines.length > 1 ? lines.filter((line) => line.id !== last.get(behavior)) : lines
    const line = choices[Math.floor(random() * choices.length)]!
    last.set(behavior, line.id)
    return line
  }
}

/** "{name}" のような目印を置き換える */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}

import ui from '../data/text/ui.json'
import { REACTION_KEYS, type Behavior, type BehaviorRule, type Command } from './balance'
import { dialogues, reactionsOf, type CharacterId, type Line, type Reaction } from './character'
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

/** 無作為に選ぶ関数を作る。同じ key で前回と同じ台詞は続けて選ばない */
function createPicker(random: Random) {
  const last = new Map<string, string>()
  return <T extends Line>(key: string, lines: T[]): T => {
    const choices = lines.length > 1 ? lines.filter((line) => line.id !== last.get(key)) : lines
    const line = choices[Math.floor(random() * choices.length)]!
    last.set(key, line.id)
    return line
  }
}

/** 行動の台詞を選ぶ関数を作る */
export function createLinePicker(character: CharacterId, random: Random = Math.random): (behavior: Behavior) => Line {
  const pick = createPicker(random)
  return (behavior) => pick(behavior, dialogues[character].lines[behavior]!)
}

/** コマンドを受けたときのリアクション台詞を選ぶ関数を作る。番号の指定か、そのキャラクターの台詞がなければ undefined を返す */
export function createReactionPicker(
  character: CharacterId,
  random: Random = Math.random,
): (rule: BehaviorRule, command: Command) => Reaction | undefined {
  const pick = createPicker(random)
  return (rule, command) => {
    const id = rule[REACTION_KEYS[command]]
    if (!id) return undefined
    // re001 なら re001a、re001b……のすべて。re001a ならその台詞だけ
    const lines = reactionsOf(character).filter((line) => line.id === id || line.id.replace(/[a-z]$/, '') === id)
    return lines.length > 0 ? pick(id, lines) : undefined
  }
}

/** "{name}" のような目印を置き換える */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}

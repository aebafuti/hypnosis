import { describe, expect, it } from 'vitest'
import data from '../data/balance.json'
import {
  AILMENTS,
  applyDifficulty,
  balance,
  balanceOf,
  BEHAVIORS,
  behaviorsOf,
  COMMANDS,
  type Balance,
  type Behavior,
  type Command,
} from './balance'
import { CHARACTERS, type CharacterId } from './character'
import { adviceFor, createGame, takeTurn, type GameState } from './rules'

/** 行動と対処法を覚えたプレイヤーの打ち方（docs/仕様/難易度.md） */
function skilled(state: GameState): Command {
  const { balance, behavior, alert, turnsLeft, lastCommand, repeat } = state
  // 残り1ターンでも、観察で延ばせるなら延ばす
  if (turnsLeft === 1 && !balance.behaviors[behavior].turnGain?.observe) return 'hypnosis'
  if (balance.behaviors[behavior].observeBoost && lastCommand !== 'observe') return 'observe'
  let command = adviceFor(state)
  // 《不機嫌》の間は雑談が逆効果になる
  const calm = state.ailments.sulky ? 'silence' : 'chat'
  const nearWin = state.depth + balance.commands.hypnosis.depth * (1 - balance.variance) >= balance.max
  if (command === 'hypnosis' && nearWin) return command
  if (command === 'hypnosis' && alert >= 60 && behavior !== 'careless' && turnsLeft > 2) command = calm
  if (command === 'hypnosis' && lastCommand === 'hypnosis' && repeat >= 1) command = alert >= 40 ? calm : 'observe'
  return command
}

/** 相手の台詞を見ず、警戒心だけで決める打ち方 */
function careless(state: GameState): Command {
  if (state.alert >= 60) return 'chat'
  if (state.lastCommand !== 'hypnosis' || Math.random() < 0.5) return 'hypnosis'
  return Math.random() < 0.5 ? 'observe' : 'silence'
}

/** 台詞の意味を半分ほど読み取れるプレイヤーの打ち方 */
const half = (state: GameState): Command => (Math.random() < 0.5 ? skilled(state) : careless(state))

function winRate(balance: Balance, play: (state: GameState) => Command, games = 5000): number {
  let wins = 0
  for (let i = 0; i < games; i++) {
    let state = createGame(balance)
    while (!state.outcome) state = takeTurn(state, play(state)).state
    if (state.outcome === 'win') wins++
  }
  return wins / games
}

/** 勝率の目標（下限と上限） */
interface Target {
  skilled: [number, number]
  half: [number, number]
}
const STANDARD: Target = { skilled: [0.9, 0.97], half: [0.24, 0.35] }
/** 難易度を変えたキャラクターの目標。書かれていなければ STANDARD */
const TARGETS: Partial<Record<CharacterId, Target>> = {
  '2': { skilled: [0.84, 0.92], half: [0.28, 0.4] },
  '3': { skilled: [0.9, 0.97], half: [0.14, 0.25] },
}

it.each(CHARACTERS)('キャラクター%sの難易度が目標から外れていない', (id) => {
  const balance = balanceOf(id)
  const rates = {
    skilled: winRate(balance, skilled),
    half: winRate(balance, half),
    careless: winRate(balance, careless),
    spam: winRate(balance, () => 'hypnosis'),
  }
  console.log(`キャラクター${id}`, rates)
  const target = TARGETS[id] ?? STANDARD
  for (const key of ['skilled', 'half'] as const) {
    expect(rates[key], key).toBeGreaterThan(target[key][0])
    expect(rates[key], key).toBeLessThan(target[key][1])
  }
  // どのキャラクターでも、台詞を見ない打ち方では勝てないようにする
  expect(rates.careless).toBeLessThan(0.03)
  expect(rates.spam).toBe(0)
})

describe('キャラクターごとの難易度', () => {
  it('書いた項目だけが置き換わり、共通の値は変わらない', () => {
    const before = structuredClone(balance)
    const hard = applyDifficulty({ turns: 12, commands: { hypnosis: { alert: 30 } }, repeat: { rate: [1, 0.5] } })
    expect(hard.turns).toBe(12)
    expect(hard.commands.hypnosis).toEqual({ depth: balance.commands.hypnosis.depth, alert: 30 })
    expect(hard.commands.chat).toEqual(balance.commands.chat)
    expect(hard.repeat).toEqual({ rate: [1, 0.5], alert: balance.repeat.alert })
    expect(balance).toEqual(before)
  })

  it('対局に反映される', () => {
    const state = createGame(applyDifficulty({ turns: 12, variance: 0, commands: { hypnosis: { depth: 20 } } }))
    expect(state.turnsLeft).toBe(12)
    expect(takeTurn(state, 'hypnosis').state.depth).toBe(20)
  })

  it('対局に出る行動は、キャラクターごとに違う', () => {
    const rough: Behavior[] = ['threat', 'punch', 'waver', 'boast', 'approach']
    const dreamy: Behavior[] = ['daydream', 'curious', 'leave', 'lean']
    const missing = (id: CharacterId) => BEHAVIORS.filter((behavior) => !behaviorsOf(balanceOf(id)).includes(behavior))
    expect(missing('1')).toEqual([...rough, ...dreamy])
    expect(missing('2')).toEqual(['think', 'avert', 'bluff', 'sleepy', 'resist', ...dreamy])
    expect(missing('3')).toEqual(['provoke', 'stare', 'think', 'avert', 'bluff', 'resist', ...rough])
  })

  it('balance.json のキャラクターごとの項目名に間違いがない', () => {
    const keysOf = (rules: object[]) => new Set(rules.flatMap((rule) => Object.keys(rule)))
    const behaviorKeys = keysOf(Object.values(balance.behaviors))
    const ailmentKeys = keysOf(Object.values(balance.ailments))
    const allowed = (path: string[]): Iterable<string> => {
      const [section, id, key] = path
      if (!section) return Object.keys(balance).filter((name) => name !== 'max')
      if (section === 'behaviors') return key ? COMMANDS : id ? behaviorKeys : BEHAVIORS
      if (section === 'ailments') return id ? ailmentKeys : AILMENTS
      return Object.keys(path.reduce<object>((value, name) => value[name as keyof typeof value], balance))
    }
    const check = (value: unknown, path: string[], where: string): void => {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return
      const names = [...allowed(path)]
      for (const [name, child] of Object.entries(value)) {
        expect(names, where).toContain(name)
        check(child, [...path, name], `${where}.${name}`)
      }
    }
    const { common: _, ...overrides } = data
    for (const [id, override] of Object.entries(overrides)) {
      expect(CHARACTERS).toContain(id)
      check(override, [], id)
    }
  })
})

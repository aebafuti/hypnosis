import data from '../data/balance.json'
import type { CharacterId } from './character'

const { common, ...overrides } = data

export const COMMANDS = ['hypnosis', 'chat', 'silence', 'observe'] as const
export type Command = (typeof COMMANDS)[number]
export type Behavior = keyof typeof common.behaviors
export type Ailment = keyof typeof common.ailments

/** コマンドごとの、リアクション台詞の項目名。balance.json と dialogue.json で同じ名前を使う */
export const REACTION_KEYS = {
  hypnosis: 'reHypnosis',
  chat: 'reChat',
  silence: 'reSilence',
  observe: 'reObserve',
} as const satisfies Record<Command, string>
export type ReactionKey = (typeof REACTION_KEYS)[Command]

/**
 * 相手の行動がコマンドに与える影響。書かれていない項目は影響なし。
 * リアクション台詞は番号（re001）で指定する。re001a のように書くと、その台詞だけを使う
 */
export interface BehaviorRule extends Partial<Record<ReactionKey, string>> {
  advice: Command
  /** 対処に1ターン取られる行動。2回続けては出ない */
  hard?: boolean
  hypnosisDepth?: number
  hypnosisAlert?: number
  chatDepth?: number
  chatAlert?: number
  silenceDepth?: number
  /** 沈黙・観察の警戒心の基本値を置き換える */
  silenceAlertBase?: number
  observeAlertBase?: number
  observeBoost?: number
  alertUnlessChat?: number
  noAlertRise?: boolean
  /** 観察以外のコマンドを使うと下がる深度 */
  hitDepth?: number
  /** 1ターンの消費とは別に増減する残りターン */
  turnGain?: Partial<Record<Command, number>>
  gains?: Partial<Record<Command, Ailment>>
}

export interface AilmentRule {
  turns: number
  good: boolean
  /** ターン終了時の変動 */
  endDepth?: number
  endAlert?: number
  /** 深度がこれ以上の間だけ続く。残りターンでは消えない */
  minDepth?: number
  /** コマンドで解除される確率 */
  clearedBy?: Partial<Record<Command, number>>
  /** 解除されたときに、代わりに発生するもの */
  clearedInto?: Ailment
  /** 発生したときに打ち消すもの */
  replaces?: Ailment
  hypnosisDepth?: number
  hypnosisAlert?: number
  chatAlert?: number
  /** 雑談の警戒心減少をなくし、代わりに上げる量 */
  chatRise?: number
  silenceDepth?: number
  alertRise?: number
}

export interface Balance {
  turns: number
  max: number
  variance: number
  commands: Record<Command, { depth: number; alert: number }>
  observeBoost: number
  maxDepthRate: number
  repeat: { rate: number[]; alert: number[] }
  awakeAlert: number
  hazeChance: number
  /** 直近 within ターンで chats 回雑談すると、ailment が発生する */
  paranoia: { chats: number; within: number; ailment: Ailment }
  /** 観察されて《反発》する条件。行動の効果で発生する分は含まない */
  observeRebel: { minAlert: number; chance: number }
  adviceMinAlert: number
  /** このキャラクターには起きない状態異常 */
  absent: Ailment[]
  ailments: Record<Ailment, AilmentRule>
  behaviors: Record<Behavior, BehaviorRule>
  appearance: {
    bands: { minDepth: number; weights: Partial<Record<Behavior, number>> }[]
    /** 催眠を一度でも使うまで出ない行動。催眠を受けた前提の台詞になるため */
    afterHypnosis: Behavior[]
    carelessMaxAlert: number
    rejectMinAlert: number
    rejectMaxDepth: number
    rejectWeight: number
    lastStandDepth: number
  }
}

/** 全キャラクター共通の数値 */
export const balance = common as Balance

type Override<T> = T extends unknown[] ? T : T extends object ? { [K in keyof T]?: Override<T[K]> } : T
/** キャラクターごとに変える数値（balance.json の番号の項目）。書いた項目だけが共通の値と置き換わる。100点満点の max は変えられない */
export type Difficulty = Override<Omit<Balance, 'max'>>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 入れ子の中まで重ねる。配列は丸ごと置き換える */
function merge(base: unknown, override: unknown): unknown {
  if (!isObject(base) || !isObject(override)) return override
  const merged = { ...base }
  for (const [key, value] of Object.entries(override)) merged[key] = merge(base[key], value)
  return merged
}

export const applyDifficulty = (override: Difficulty): Balance => merge(balance, override) as Balance

/** そのキャラクターと対局するときの数値。balance.json の番号の項目に書かれていなければ共通の値 */
export function balanceOf(id: CharacterId): Balance {
  return applyDifficulty((overrides as Partial<Record<CharacterId, Difficulty>>)[id] ?? {})
}

export const AILMENTS = Object.keys(common.ailments) as Ailment[]
export const BEHAVIORS = Object.keys(common.behaviors) as Behavior[]

/** その数値の対局で出ることがある行動。台詞と内心が必要になる */
export function behaviorsOf({ appearance }: Balance): Behavior[] {
  const drawn = new Set(appearance.bands.flatMap((band) => Object.keys(band.weights)))
  // 平常は1ターン目、拒絶は警戒されたとき、最後の抵抗は深度が80に届いたときに、出現率の表とは別に出る
  for (const id of ['normal', 'reject', 'last']) drawn.add(id)
  return BEHAVIORS.filter((id) => drawn.has(id))
}

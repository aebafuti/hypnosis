import { AILMENTS, BEHAVIORS, type Ailment, type AilmentRule, type Balance, type Behavior, type Command } from './balance'

export type Outcome = 'win' | 'alert' | 'timeout'
export type Random = () => number

export interface GameState {
  /** この対局で使う数値。キャラクターによって変わる */
  balance: Balance
  depth: number
  alert: number
  turnsLeft: number
  /** 経過したターン数。残りターンは増えることがあるため、別に数える */
  turn: number
  behavior: Behavior
  /** 状態異常ごとの残りターン */
  ailments: Partial<Record<Ailment, number>>
  lastCommand: Command | null
  /** 同じコマンドを続けた回数。1回目は0 */
  repeat: number
  /** 観察による次のコマンドの倍率 */
  boost: number
  /** 直前に観察し、今の行動が見えている */
  revealed: boolean
  /** 雑談を使ったときの経過ターン */
  chatTurns: number[]
  /** 催眠を一度でも使った */
  hypnotized: boolean
  lastStandDone: boolean
  /** 警戒心が下がるまで《覚醒》を再発させない */
  awakeLocked: boolean
  outcome: Outcome | null
}

export interface TurnResult {
  state: GameState
  /** コマンドによる変動 */
  depthChange: number
  alertChange: number
  /** ターン終了時の変動 */
  endDepthChange: number
  endAlertChange: number
  /** 1ターンの消費とは別に増減した残りターン */
  turnsChange: number
  gained: Ailment[]
  /** 相手が殴ってきたターンの結果。殴ってこなければ null */
  attack: 'hit' | 'evaded' | null
}

interface Change {
  depth: number
  alert: number
}

export function createGame(balance: Balance): GameState {
  return {
    balance,
    depth: 0,
    alert: 0,
    turnsLeft: balance.turns,
    turn: 0,
    behavior: 'normal',
    ailments: {},
    lastCommand: null,
    repeat: 0,
    boost: 1,
    revealed: false,
    chatTurns: [],
    hypnotized: false,
    lastStandDone: false,
    awakeLocked: false,
    outcome: null,
  }
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.round(value)))

function repeatCount(state: GameState, command: Command): number {
  const exempt = command === 'silence' && state.ailments.haze
  return command === state.lastCommand && !exempt ? state.repeat + 1 : 0
}

function activeRules(state: GameState, cleared: Ailment[] = []): AilmentRule[] {
  return AILMENTS.filter((id) => state.ailments[id] && !cleared.includes(id)).map((id) => state.balance.ailments[id])
}

/** 発生中の状態異常の倍率をすべて掛ける */
function rateOf(rules: AilmentRule[], key: 'hypnosisDepth' | 'hypnosisAlert' | 'chatAlert' | 'alertRise'): number {
  return rules.reduce((rate, rule) => rate * (rule[key] ?? 1), 1)
}

/** ランダムな幅を付ける前の変動量（docs/仕様/ルール.md の「計算式」） */
export function baseChange(state: GameState, command: Command): Change {
  const { balance } = state
  const behavior = balance.behaviors[state.behavior]
  const active = activeRules(state)
  const base = balance.commands[command]
  const step = Math.min(repeatCount(state, command), balance.repeat.rate.length - 1)
  const favor = state.boost * balance.repeat.rate[step]!

  let depth = 0
  let rise = 0
  let fall = 0

  switch (command) {
    case 'hypnosis': {
      const rate = favor * (behavior.hypnosisDepth ?? 1) * rateOf(active, 'hypnosisDepth')
      depth = base.depth * Math.min(rate, balance.maxDepthRate)
      rise = base.alert * (behavior.hypnosisAlert ?? 1) * rateOf(active, 'hypnosisAlert')
      break
    }
    case 'chat':
      depth = base.depth * (behavior.chatDepth ?? 1)
      // 深度が増える雑談（質問・疑念への受け答え）は、有利な効果として強化する
      if (depth > 0) depth *= favor
      fall = base.alert * favor * (behavior.chatAlert ?? 1) * rateOf(active, 'chatAlert')
      for (const { chatRise } of active) {
        if (!chatRise) continue
        fall = 0
        rise += chatRise
      }
      break
    case 'silence': {
      const bonus = active.reduce((sum, rule) => sum + (rule.silenceDepth ?? 0), behavior.silenceDepth ?? 0)
      depth = bonus * favor
      fall = (behavior.silenceAlertBase ?? base.alert) * favor
      break
    }
    case 'observe': {
      const alert = behavior.observeAlertBase ?? base.alert
      if (alert < 0) fall = alert * favor
      else rise = alert
      break
    }
  }

  if (command !== 'chat') rise += behavior.alertUnlessChat ?? 0
  rise += balance.repeat.alert[step]!
  rise *= rateOf(active, 'alertRise')
  if (behavior.noAlertRise) rise = 0
  if (attackResult(state, command) === 'hit') depth -= behavior.hitDepth!

  return { depth, alert: rise + fall }
}

/** 殴ってくる相手の攻撃は、観察だけが避けられる */
function attackResult(state: GameState, command: Command): TurnResult['attack'] {
  if (!state.balance.behaviors[state.behavior].hitDepth) return null
  return command === 'observe' ? 'evaded' : 'hit'
}

/** 変動量を反映し、ターン終了時の効果まで進める */
function settle(
  state: GameState,
  change: Change,
  rolls: { depth: number; alert: number; endDepth: number; endAlert: number },
  cleared: Ailment[],
) {
  const { max } = state.balance
  const depthAfter = clamp(state.depth + change.depth * rolls.depth, max)
  const alertAfter = clamp(state.alert + change.alert * rolls.alert, max)
  let depth = depthAfter
  let alert = alertAfter
  const judge = (): Outcome | null => (depth >= max ? 'win' : alert >= max ? 'alert' : null)

  let outcome = judge()
  if (!outcome) {
    for (const rule of activeRules(state, cleared)) {
      if (rule.endDepth) depth = clamp(depth + rule.endDepth * rolls.endDepth, max)
      if (rule.endAlert) alert = clamp(alert + rule.endAlert * rolls.endAlert, max)
    }
    outcome = judge()
  }
  return { depthAfter, alertAfter, depth, alert, outcome }
}

/** コマンドで解除される状態異常。同じコマンドで発生し直すものは解除しない。happens は、その確率の抽選に当たったかを返す */
function clearedAilments(state: GameState, command: Command, happens: (chance: number) => boolean): Ailment[] {
  const { ailments, behaviors } = state.balance
  const gain = behaviors[state.behavior].gains?.[command]
  const replaced = gain && ailments[gain].replaces
  return AILMENTS.filter(
    (id) =>
      state.ailments[id] && id !== gain && (id === replaced || happens(ailments[id].clearedBy?.[command] ?? 0)),
  )
}

export function takeTurn(state: GameState, command: Command, random: Random = Math.random): TurnResult {
  if (state.outcome) throw new Error('対局は終了しています')

  const { balance } = state
  const behavior = balance.behaviors[state.behavior]
  const roll = () => 1 - balance.variance + random() * balance.variance * 2
  const rolls = { depth: roll(), alert: roll(), endDepth: roll(), endAlert: roll() }
  const cleared = clearedAilments(state, command, (chance) => chance >= 1 || (chance > 0 && random() < chance))
  const settled = settle(state, baseChange(state, command), rolls, cleared)

  const next: GameState = {
    ...state,
    depth: settled.depth,
    alert: settled.alert,
    outcome: settled.outcome,
    ailments: {},
    lastCommand: command,
    repeat: repeatCount(state, command),
    boost: command === 'observe' ? (behavior.observeBoost ?? balance.observeBoost) : 1,
    revealed: false,
    chatTurns: command === 'chat' ? [...state.chatTurns, state.turn] : state.chatTurns,
    hypnotized: state.hypnotized || command === 'hypnosis',
  }
  const result: TurnResult = {
    state: next,
    depthChange: settled.depthAfter - state.depth,
    alertChange: settled.alertAfter - state.alert,
    endDepthChange: settled.depth - settled.depthAfter,
    endAlertChange: settled.alert - settled.alertAfter,
    turnsChange: 0,
    gained: [],
    attack: attackResult(state, command),
  }

  // 状態異常の残りターンを減らしてから、新しく発生したものを付ける
  for (const id of AILMENTS) {
    const left = state.ailments[id]
    if (left && left > 1 && !cleared.includes(id)) next.ailments[id] = left - 1
  }
  if (next.outcome) return result

  result.gained = gainedAilments(state, next, command, cleared, random)
  for (const id of result.gained) {
    const { turns, replaces } = balance.ailments[id]
    next.ailments[id] = turns
    if (replaces) delete next.ailments[replaces]
  }
  updateByDepth(state, next, result.gained)
  next.awakeLocked = next.alert >= balance.awakeAlert

  next.turn += 1
  const turnsAfter = state.turnsLeft - 1
  next.turnsLeft = Math.max(0, turnsAfter + (behavior.turnGain?.[command] ?? 0))
  result.turnsChange = next.turnsLeft - turnsAfter
  if (next.turnsLeft <= 0) {
    next.outcome = 'timeout'
    return result
  }

  next.behavior = drawBehavior(next, random)
  if (next.depth >= balance.appearance.lastStandDepth) next.lastStandDone = true
  next.revealed = command === 'observe'
  return result
}

/** 深度が条件を満たす間だけ続く状態異常を付け外しする。知らせるのは付いたときだけ */
function updateByDepth(before: GameState, after: GameState, gained: Ailment[]): void {
  const { ailments, absent } = before.balance
  for (const id of AILMENTS) {
    const { minDepth, turns } = ailments[id]
    if (minDepth === undefined || absent.includes(id)) continue
    delete after.ailments[id]
    if (after.depth < minDepth) continue
    after.ailments[id] = turns
    if (!before.ailments[id]) gained.push(id)
  }
}

function gainedAilments(
  before: GameState,
  after: GameState,
  command: Command,
  cleared: Ailment[],
  random: Random,
): Ailment[] {
  const { balance } = before
  const gained = new Set<Ailment>()

  const fromBehavior = balance.behaviors[before.behavior].gains?.[command]
  if (fromBehavior) gained.add(fromBehavior)
  for (const id of cleared) {
    const { clearedInto } = balance.ailments[id]
    if (clearedInto) gained.add(clearedInto)
  }

  const { minAlert, chance } = balance.observeRebel
  const canRebel = command === 'observe' && before.alert >= minAlert && !balance.absent.includes('rebel')
  if (canRebel && random() < chance) gained.add('rebel')

  const canHaze = command === 'hypnosis' || command === 'silence'
  if (canHaze && before.ailments.drowsy && !before.ailments.haze && random() < balance.hazeChance) {
    gained.add('haze')
  }

  const { chats, within, ailment } = balance.paranoia
  const recent = after.chatTurns.filter((turn) => before.turn - turn < within)
  if (command === 'chat' && recent.length >= chats) gained.add(ailment)

  if (after.alert >= balance.awakeAlert && !before.awakeLocked) gained.add('awake')

  return [...gained].filter((id) => !balance.absent.includes(id))
}

/** 次の行動を抽選する（docs/仕様/相手の行動.md の「出現率」） */
export function drawBehavior(state: GameState, random: Random): Behavior {
  const { balance } = state
  const rule = balance.appearance
  if (state.depth >= rule.lastStandDepth && !state.lastStandDone) return 'last'

  const band = rule.bands.findLast((b) => state.depth >= b.minDepth)!
  const weights = { ...band.weights }
  if (state.alert >= rule.rejectMinAlert && state.depth < rule.rejectMaxDepth) weights.reject = rule.rejectWeight
  if (!state.hypnotized) for (const id of rule.afterHypnosis) delete weights[id]
  if (state.alert >= rule.carelessMaxAlert) delete weights.careless
  delete weights[state.behavior]
  if (balance.behaviors[state.behavior].hard) {
    for (const id of BEHAVIORS) if (balance.behaviors[id].hard) delete weights[id]
  }

  const entries = Object.entries(weights) as [Behavior, number][]
  let point = random() * entries.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [id, weight] of entries) {
    point -= weight
    if (point < 0) return id
  }
  return entries[entries.length - 1]![0]
}

/** 警戒心を下げたいとき、雑談より沈黙が向いている行動 */
const CALM_BY_SILENCE: Behavior[] = ['think', 'sleepy', 'resist', 'mute', 'noreact', 'threat', 'curious', 'lean']
/** 警戒心を下げたいときでも、観察が向いている行動 */
const CALM_BY_OBSERVE: Behavior[] = ['last', 'punch']
/** 警戒心が低くても、催眠より先に対処した方がよい行動 */
const HANDLE_FIRST: Behavior[] = ['reject', 'resist', 'threat', 'punch', 'boast', 'last', 'lean']

/** 観察した次のターンに光らせるコマンド（docs/仕様/相手の行動.md の「有効なコマンドの表示」） */
export function adviceFor(state: GameState): Command {
  const { balance, behavior, ailments } = state
  const chatRise = activeRules(state).reduce((sum, rule) => sum + (rule.chatRise ?? 0), 0)
  // 雑談が逆効果のときは、沈黙で落ち着かせる
  const calmByChat = chatRise > 0 ? 'silence' : 'chat'
  // 残りターンが減るより、引き止めて警戒される方がよい。ただし負けるなら引き止めない
  if (behavior === 'leave') {
    return state.alert + baseChange(state, 'chat').alert * (1 + balance.variance) >= balance.max ? 'silence' : 'chat'
  }
  if (behavior === 'daydream') return 'observe'
  if (behavior === 'question') return calmByChat
  if (ailments.haze) return 'silence'

  // 深度は最も小さく、警戒心は最も大きく動いた場合で考える
  const low = 1 - balance.variance
  const high = 1 + balance.variance
  const rolls = { depth: low, alert: high, endDepth: low, endAlert: high }
  const cleared = clearedAilments(state, 'hypnosis', (chance) => chance >= 1)
  const worst = settle(state, baseChange(state, 'hypnosis'), rolls, cleared)
  if (worst.outcome === 'win') return 'hypnosis'
  // 負けるか、《覚醒》で深度を失うほど警戒されるなら、先に落ち着かせる
  if (worst.outcome === 'alert' || worst.alert >= balance.awakeAlert) {
    if (CALM_BY_SILENCE.includes(behavior)) return 'silence'
    return CALM_BY_OBSERVE.includes(behavior) ? 'observe' : calmByChat
  }

  const rule = balance.behaviors[behavior]
  const advice = rule.advice === 'chat' ? calmByChat : rule.advice
  if (HANDLE_FIRST.includes(behavior)) return advice
  // 《慢心》《夢中》は次の催眠で消えるので、隙があるうちに使う
  if (ailments.conceit || ailments.engross) return 'hypnosis'
  if (behavior === 'curious') return advice
  // 警戒心が低いうちは、落ち着かせるより催眠を進めた方がよい
  return advice !== 'observe' && state.alert < balance.adviceMinAlert ? 'hypnosis' : advice
}

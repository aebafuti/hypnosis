import { describe, expect, it } from 'vitest'
import { AILMENTS, applyDifficulty, balance, balanceOf, BEHAVIORS, COMMANDS, type Behavior, type Command } from './balance'
import { adviceFor, baseChange, createGame, drawBehavior, takeTurn, type GameState } from './rules'

/** 変動幅が1.0倍になり、確率30%の抽選には外れる */
const middle = () => 0.5
const game = (patch: Partial<GameState> = {}): GameState => ({ ...createGame(balance), ...patch })
const change = (behavior: Behavior, command: Command, patch: Partial<GameState> = {}) =>
  baseChange(game({ behavior, ...patch }), command)

describe('コマンドの基本値', () => {
  it.each([
    ['hypnosis', 14, 25],
    ['chat', -5, -20],
    ['silence', 0, -5],
    ['observe', 0, 4],
  ] as const)('%s', (command, depth, alert) => {
    expect(change('normal', command)).toEqual({ depth, alert })
  })

  it('変動幅は0.9〜1.1倍で、深度と警戒心は別々に決まる', () => {
    const rolls = [0, 1, 0.5, 0.5]
    const { state } = takeTurn(game(), 'hypnosis', () => rolls.shift() ?? 0.5)
    expect(state.depth).toBe(13)
    expect(state.alert).toBe(28)
  })

  it('0〜100に収まる', () => {
    const { state } = takeTurn(game(), 'chat', middle)
    expect([state.depth, state.alert]).toEqual([0, 0])
  })
})

describe('連続使用と観察', () => {
  it('同じコマンドを続けると効果が下がり警戒心が増える', () => {
    const second = change('normal', 'hypnosis', { lastCommand: 'hypnosis', repeat: 0 })
    expect(second.depth).toBeCloseTo(9.8)
    expect(second.alert).toBe(30)
    const fourth = change('normal', 'hypnosis', { lastCommand: 'hypnosis', repeat: 2 })
    expect(fourth).toEqual({ depth: 7, alert: 35 })
  })

  it('観察は次の1回だけ有利な効果を強める', () => {
    const observed = takeTurn(game(), 'observe', middle).state
    expect(observed.boost).toBe(1.5)
    expect(observed.revealed).toBe(true)
    const next = takeTurn(observed, 'silence', middle).state
    expect(next.boost).toBe(1)
    expect(next.revealed).toBe(false)
  })

  it.each(['bluff', 'mute'] as const)('%s のときの観察は2倍', (behavior) => {
    expect(takeTurn(game({ behavior }), 'observe', middle).state.boost).toBe(2)
  })

  it('観察による警戒心の減少は強化され、《警戒》では増えない', () => {
    expect(change('last', 'observe', { boost: 1.5 }).alert).toBe(-22.5)
    expect(change('last', 'observe', { ailments: { guard: 1 } }).alert).toBe(-15)
  })

  it('観察は警戒心の上昇と雑談の深度減少を強めない', () => {
    expect(change('normal', 'hypnosis', { boost: 1.5 })).toEqual({ depth: 21, alert: 25 })
    expect(change('normal', 'chat', { boost: 1.5 })).toEqual({ depth: -5, alert: -30 })
  })

  it('質問・疑念への雑談で増える深度は、有利な効果として強める', () => {
    expect(change('question', 'chat', { boost: 1.5 })).toEqual({ depth: 7.5, alert: -45 })
    expect(change('doubt', 'chat', { boost: 1.5 })).toEqual({ depth: 7.5, alert: -30 })
  })

  it('深度の倍率は合計3倍まで', () => {
    const { depth } = change('provoke', 'hypnosis', { boost: 2, ailments: { focus: 1 } })
    expect(depth).toBe(42)
  })
})

describe('相手の行動', () => {
  it.each([
    ['calm', 'hypnosis', 14, 12.5],
    ['provoke', 'hypnosis', 21, 25],
    ['question', 'hypnosis', 14, 45],
    ['question', 'silence', 0, 15],
    ['question', 'chat', 5, -30],
    ['doubt', 'hypnosis', 14, 50],
    ['doubt', 'chat', 5, -20],
    ['stare', 'observe', 0, 15],
    ['avert', 'hypnosis', 7, 25],
    ['avert', 'observe', 0, 0],
    ['sleepy', 'chat', -10, -20],
    ['resist', 'silence', 0, -15],
    ['careless', 'hypnosis', 14, 0],
    ['reject', 'hypnosis', 0, 25],
    ['mute', 'silence', 0, -5],
    ['blank', 'silence', 10, -5],
    ['last', 'hypnosis', 7, 37.5],
    ['last', 'silence', 0, -5],
    ['last', 'observe', 0, -15],
    ['noreact', 'hypnosis', 17.5, 25],
  ] as const)('%s に %s', (behavior, command, depth, alert) => {
    expect(change(behavior, command)).toEqual({ depth, alert })
  })

  it.each(['stare', 'reject'] as const)('%s に雑談しても深度は減らない', (behavior) => {
    const { state } = takeTurn(game({ behavior, depth: 30, alert: 60 }), 'chat', middle)
    expect([state.depth, state.alert]).toEqual([30, 40])
  })

  it('無反応に雑談しても数値は変わらない', () => {
    const { state } = takeTurn(game({ behavior: 'noreact', depth: 85, alert: 30 }), 'chat', middle)
    expect([state.depth, state.alert]).toEqual([85, 30])
  })
})

describe('状態異常', () => {
  it.each([
    ['sleepy', 'hypnosis', 'drowsy', 3],
    ['sleepy', 'silence', 'drowsy', 3],
    ['think', 'silence', 'confuse', 2],
    ['stare', 'chat', 'focus', 2],
    ['resist', 'hypnosis', 'guard', 2],
  ] as const)('%s に %s で %s', (behavior, command, ailment, turns) => {
    const { state, gained } = takeTurn(game({ behavior }), command, middle)
    expect(gained).toContain(ailment)
    expect(state.ailments[ailment]).toBe(turns)
  })

  it('傾眠は次のターンから3回、深度を5上げる', () => {
    let state = takeTurn(game({ behavior: 'sleepy', depth: 40 }), 'silence', middle).state
    expect(state.depth).toBe(40)
    const gains: number[] = []
    for (const command of ['observe', 'silence', 'observe', 'silence'] as const) {
      const result = takeTurn({ ...state, behavior: 'normal' }, command, middle)
      gains.push(result.endDepthChange)
      state = result.state
    }
    expect(gains).toEqual([5, 5, 5, 0])
  })

  it('雑談で傾眠と意識混濁が解除され、そのターンの深度上昇もない', () => {
    const before = game({ depth: 50, alert: 50, ailments: { drowsy: 3, haze: 2, focus: 2 } })
    const { state, endDepthChange } = takeTurn(before, 'chat', middle)
    expect(endDepthChange).toBe(0)
    expect(state.ailments).toEqual({ focus: 1 })
  })

  it('意識混濁は傾眠中に30%で発生し、沈黙で深度15・連続扱いなし', () => {
    const drowsy = game({ depth: 40, ailments: { drowsy: 2 } })
    expect(takeTurn(drowsy, 'silence', () => 0.29).gained).toContain('haze')
    expect(takeTurn(drowsy, 'silence', () => 0.31).gained).not.toContain('haze')
    const hazed = change('normal', 'silence', { ailments: { haze: 2 }, lastCommand: 'silence', repeat: 1 })
    expect(hazed).toEqual({ depth: 15, alert: -5 })
  })

  it('覚醒は警戒心70以上で発生し、70未満に下がるまで再発しない', () => {
    const first = takeTurn(game({ alert: 60 }), 'hypnosis', middle)
    expect(first.gained).toContain('awake')
    const calm = { ...first.state, behavior: 'normal' as const }
    expect(takeTurn(calm, 'observe', middle).gained).not.toContain('awake')
    expect(takeTurn(game({ alert: 60, awakeLocked: false }), 'hypnosis', middle).state.awakeLocked).toBe(true)
    expect(takeTurn({ ...calm, alert: 75 }, 'chat', middle).state.awakeLocked).toBe(false)
  })

  it('疑心暗鬼は直近4ターンで3回目の雑談で発生', () => {
    expect(takeTurn(game({ turn: 5, chatTurns: [2, 3] }), 'chat', middle).gained).toContain('paranoia')
    expect(takeTurn(game({ turn: 5, chatTurns: [1, 3] }), 'chat', middle).gained).not.toContain('paranoia')
  })

  it('混乱・警戒・疑心暗鬼の倍率', () => {
    expect(change('normal', 'hypnosis', { ailments: { confuse: 1 } }).alert).toBe(12.5)
    expect(change('normal', 'hypnosis', { ailments: { guard: 1 } }).alert).toBe(50)
    expect(change('normal', 'chat', { ailments: { paranoia: 1 } }).alert).toBe(-10)
  })
})

describe('勝敗', () => {
  it('同時に100なら勝利', () => {
    expect(takeTurn(game({ depth: 95, alert: 95 }), 'hypnosis', middle).state.outcome).toBe('win')
  })
  it('警戒心100で敗北', () => {
    expect(takeTurn(game({ alert: 90 }), 'hypnosis', middle).state.outcome).toBe('alert')
  })
  it('最後のターンに100へ届けば勝利、届かなければ時間切れ', () => {
    expect(takeTurn(game({ depth: 90, turnsLeft: 1 }), 'hypnosis', middle).state.outcome).toBe('win')
    expect(takeTurn(game({ depth: 50, turnsLeft: 1 }), 'hypnosis', middle).state.outcome).toBe('timeout')
  })
  it('傾眠の深度上昇でも勝利する', () => {
    const { state } = takeTurn(game({ depth: 96, ailments: { drowsy: 1 } }), 'silence', middle)
    expect(state.outcome).toBe('win')
  })
})

describe('行動の抽選', () => {
  const drawn = (patch: Partial<GameState>) => {
    const state = game(patch)
    return new Set(Array.from({ length: 200 }, (_, i) => drawBehavior(state, () => i / 200)))
  }
  it('直前と同じ行動は出ない', () => {
    for (const behavior of BEHAVIORS) {
      for (const depth of [0, 20, 40, 60, 80]) {
        expect(drawn({ behavior, depth, lastStandDone: true })).not.toContain(behavior)
      }
    }
  })
  it('厄介な行動は2回続かない', () => {
    const hard = BEHAVIORS.filter((id) => balance.behaviors[id].hard)
    expect(hard).toEqual(['question', 'doubt', 'avert', 'resist', 'reject', 'threat', 'punch', 'approach', 'leave'])
    for (const behavior of hard) {
      for (const depth of [0, 20, 40, 60]) {
        const next = [...drawn({ behavior, depth, alert: 60, hypnotized: true })]
        expect(next.length).toBeGreaterThan(1)
        expect(next.filter((id) => hard.includes(id))).toEqual([])
      }
    }
  })
  it('余裕・挑発・疑念は、催眠を一度使うまで出ない', () => {
    const locked: Behavior[] = ['calm', 'provoke', 'doubt']
    for (const behavior of BEHAVIORS) {
      for (const depth of [0, 20, 40]) {
        for (const alert of [0, 40, 60]) {
          const next = [...drawn({ behavior, depth, alert })]
          expect(next.length).toBeGreaterThan(0)
          expect(next.filter((id) => !id || locked.includes(id))).toEqual([])
        }
      }
    }
    expect([...drawn({ hypnotized: true })]).toEqual(expect.arrayContaining(locked))
  })
  it('催眠を使ったことは、その後ほかのコマンドを使っても残る', () => {
    expect(takeTurn(game(), 'observe', middle).state.hypnotized).toBe(false)
    const after = takeTurn(game(), 'hypnosis', middle).state
    expect(after.hypnotized).toBe(true)
    expect(takeTurn(after, 'chat', middle).state.hypnotized).toBe(true)
  })
  it('警戒心による油断と拒絶の条件', () => {
    expect(drawn({ alert: 39 })).toContain('careless')
    expect(drawn({ alert: 40 })).not.toContain('careless')
    expect(drawn({ alert: 59 })).not.toContain('reject')
    expect(drawn({ alert: 60 })).toContain('reject')
    expect(drawn({ alert: 60, depth: 80, lastStandDone: true })).not.toContain('reject')
  })
  it('初めて深度80以上になると最後の抵抗', () => {
    expect([...drawn({ depth: 80 })]).toEqual(['last'])
    const { state } = takeTurn(game({ depth: 75 }), 'hypnosis', middle)
    expect(state.behavior).toBe('last')
    expect(state.lastStandDone).toBe(true)
  })
})

describe('有効なコマンド', () => {
  it('判定の順番', () => {
    expect(adviceFor(game({ behavior: 'question', depth: 99, ailments: { haze: 1 } }))).toBe('chat')
    expect(adviceFor(game({ behavior: 'normal', ailments: { haze: 1 } }))).toBe('silence')
    expect(adviceFor(game({ behavior: 'doubt', depth: 90, alert: 50 }))).toBe('hypnosis')
    expect(adviceFor(game({ behavior: 'normal', alert: 80 }))).toBe('chat')
    expect(adviceFor(game({ behavior: 'noreact', depth: 50, alert: 80 }))).toBe('silence')
    expect(adviceFor(game({ behavior: 'doubt', alert: 10 }))).toBe('hypnosis')
    expect(adviceFor(game({ behavior: 'doubt', alert: 30 }))).toBe('chat')
    expect(adviceFor(game({ behavior: 'stare', alert: 0 }))).toBe('hypnosis')
    expect(adviceFor(game({ behavior: 'stare', alert: 30 }))).toBe('chat')
    expect(adviceFor(game({ behavior: 'think', alert: 0 }))).toBe('hypnosis')
    expect(adviceFor(game({ behavior: 'think', alert: 30 }))).toBe('silence')
    expect(adviceFor(game({ behavior: 'resist', alert: 0 }))).toBe('silence')
    expect(adviceFor(game({ behavior: 'normal', depth: 30, alert: 50 }))).toBe('chat')
    expect(adviceFor(game({ behavior: 'sleepy', depth: 50, alert: 60 }))).toBe('silence')
    expect(adviceFor(game({ behavior: 'avert', depth: 30, alert: 30, boost: 1.5 }))).toBe('observe')
    expect(adviceFor(game({ behavior: 'mute', depth: 65, alert: 30, boost: 1.5 }))).toBe('hypnosis')
    expect(adviceFor(game({ behavior: 'last', depth: 80, alert: 30, boost: 1.5 }))).toBe('observe')
    expect(adviceFor(game({ behavior: 'last', depth: 80, alert: 80, boost: 1.5 }))).toBe('observe')
  })
})

describe('不良（キャラクター2）', () => {
  const delinquent = balanceOf('2')
  const rough = (patch: Partial<GameState> = {}): GameState => ({ ...createGame(delinquent), hypnotized: true, ...patch })
  const low = () => 0.29
  const high = () => 0.51

  it('殴られると深度が下がり、観察だけが避けられる', () => {
    const punched = rough({ behavior: 'punch', depth: 50, alert: 20 })
    expect(baseChange(punched, 'hypnosis').depth).toBe(-6)
    expect(baseChange(punched, 'chat').depth).toBe(-25)
    expect(baseChange(punched, 'silence').depth).toBe(-20)
    expect(baseChange(punched, 'observe').depth).toBe(0)
    expect(takeTurn(punched, 'observe', middle).state.boost).toBe(2)
  })

  it('殴られたか避けたかを、殴ってきたターンだけ知らせる', () => {
    const attacks = (state: GameState) => COMMANDS.map((command) => [command, takeTurn(state, command, middle).attack])
    expect(Object.fromEntries(attacks(rough({ behavior: 'punch', depth: 50 })))).toEqual({
      hypnosis: 'hit',
      chat: 'hit',
      silence: 'hit',
      observe: 'evaded',
    })
    expect(new Set(attacks(rough({ behavior: 'threat', depth: 50 })).map(([, attack]) => attack))).toEqual(new Set([null]))
    // 深度が0で下がらなくても、殴られたことは知らせる
    expect(takeTurn(rough({ behavior: 'punch', depth: 0 }), 'silence', middle)).toMatchObject({ depthChange: 0, attack: 'hit' })
  })

  it.each(['threat', 'punch'] as const)('%s は観察で反発、沈黙で慢心になる', (behavior) => {
    const state = rough({ behavior, depth: 30 })
    expect(takeTurn(state, 'observe', middle).state.ailments).toEqual({ rebel: 3 })
    expect(takeTurn(state, 'silence', middle).state.ailments).toEqual({ conceit: 3 })
    expect(takeTurn(state, 'hypnosis', middle).state.ailments).toEqual({})
  })

  it('自慢は雑談で慢心、催眠と沈黙で反発になる', () => {
    const state = rough({ behavior: 'boast', depth: 30, alert: 30 })
    expect(takeTurn(state, 'chat', middle)).toMatchObject({ depthChange: 0, alertChange: 0 })
    expect(takeTurn(state, 'chat', middle).state.ailments).toEqual({ conceit: 3 })
    expect(takeTurn(state, 'hypnosis', middle).state.ailments).toEqual({ rebel: 3 })
    expect(takeTurn(state, 'silence', middle).state.ailments).toEqual({ rebel: 3 })
    expect(takeTurn(state, 'observe', middle).state.ailments).toEqual({})
  })

  it('反発中の自慢に沈黙しても、反発は慢心に変わらず続く', () => {
    const state = rough({ behavior: 'boast', alert: 30, ailments: { rebel: 1 } })
    for (const random of [low, middle, high]) {
      const { state: next, gained, endAlertChange } = takeTurn(state, 'silence', random)
      expect([next.ailments, gained]).toEqual([{ rebel: 3 }, ['rebel']])
      expect(endAlertChange).toBeGreaterThan(0)
    }
    expect(takeTurn(state, 'chat', middle).state.ailments).toEqual({ conceit: 3 })
  })

  it('接近は催眠が深く効くが強く警戒され、雑談で落ち着く', () => {
    const state = rough({ behavior: 'approach', depth: 40, alert: 30 })
    expect(baseChange(state, 'hypnosis')).toEqual({ depth: 21, alert: 64 })
    expect(baseChange({ ...state, ailments: { conceit: 2 } }, 'hypnosis')).toEqual({ depth: 31.5, alert: 32 })
    expect(takeTurn(state, 'chat', middle)).toMatchObject({ depthChange: 0, alertChange: -25 })
  })

  it('反発と慢心は同時に付かず、後から付いた方が残る', () => {
    const angry = takeTurn(rough({ behavior: 'threat', alert: 50, ailments: { rebel: 2 } }), 'silence', high)
    expect(angry.state.ailments).toEqual({ conceit: 3 })
    expect(angry.endAlertChange).toBe(0)
    const smug = takeTurn(rough({ behavior: 'threat', alert: 50, ailments: { conceit: 2 } }), 'observe', middle)
    expect(smug.state.ailments).toEqual({ rebel: 3 })
  })

  it('反発は沈黙で50%で解除され、慢心に変わる', () => {
    const state = rough({ alert: 50, ailments: { rebel: 2 } })
    const calmed = takeTurn(state, 'silence', () => 0.49)
    expect(calmed.state.ailments).toEqual({ conceit: 3 })
    expect(calmed.gained).toEqual(['conceit'])
    const still = takeTurn(state, 'silence', high)
    expect(still.state.ailments).toEqual({ rebel: 1 })
    expect(still.endAlertChange).toBe(8)
  })

  it('観察による反発は、警戒心40以上のときに30%で起きる', () => {
    expect(takeTurn(rough({ alert: 40 }), 'observe', low).gained).toEqual(['rebel'])
    expect(takeTurn(rough({ alert: 40 }), 'observe', middle).gained).toEqual([])
    expect(takeTurn(rough({ alert: 39 }), 'observe', low).gained).toEqual([])
    expect(takeTurn(game({ alert: 60 }), 'observe', low).gained).toEqual([])
  })

  it('慢心は警戒心を下げ、催眠を強めて解除される', () => {
    const state = rough({ depth: 20, alert: 50, ailments: { conceit: 3 } })
    expect(baseChange(state, 'hypnosis')).toEqual({ depth: 21, alert: 16 })
    const waited = takeTurn(state, 'observe', middle)
    expect([waited.endAlertChange, waited.state.ailments.conceit]).toEqual([-8, 2])
    const struck = takeTurn(state, 'hypnosis', middle)
    expect([struck.endAlertChange, struck.state.ailments.conceit]).toEqual([0, undefined])
  })

  it('反発で警戒心が100になれば敗北する', () => {
    const { state } = takeTurn(rough({ alert: 90, ailments: { rebel: 1 } }), 'observe', middle)
    expect([state.alert, state.outcome]).toEqual([100, 'alert'])
  })

  it('困惑は深度60以上の間だけ続き、付いたときだけ知らせる', () => {
    const entered = takeTurn(rough({ depth: 50 }), 'hypnosis', middle)
    expect(entered.gained).toEqual(['daze'])
    expect(baseChange({ ...entered.state, behavior: 'normal' }, 'observe').depth).toBe(0)
    const kept = takeTurn({ ...entered.state, behavior: 'normal' }, 'observe', middle)
    expect([kept.gained, kept.state.ailments]).toEqual([[], { daze: 1 }])
    expect(baseChange(rough({ depth: 64, ailments: { daze: 1 } }), 'hypnosis').depth).toBe(17.5)
    const lost = takeTurn(rough({ behavior: 'punch', depth: 64, ailments: { daze: 1 } }), 'silence', middle)
    expect(lost.state.ailments.daze).toBeUndefined()
    expect(takeTurn(game({ depth: 50 }), 'hypnosis', middle).gained).toEqual([])
  })

  it('対局を通して、起きないはずの状態異常は起きない', () => {
    const played = (balance: typeof delinquent, seed: number) => {
      let value = seed
      const random = () => (value = (value * 16807) % 2147483647) / 2147483647
      const seen = new Set<string>()
      for (let i = 0; i < 500; i++) {
        let state = createGame(balance)
        while (!state.outcome) {
          const command = (['hypnosis', 'chat', 'silence', 'observe'] as const)[Math.floor(random() * 4)]!
          state = takeTurn(state, command, random).state
          for (const id of Object.keys(state.ailments)) seen.add(id)
        }
      }
      return AILMENTS.filter((id) => seen.has(id))
    }
    // 深度が伸びやすい設定にして、終盤の状態異常まで見る
    const deep = (base: typeof delinquent) => ({ ...base, commands: applyDifficulty({ commands: { hypnosis: { depth: 25 } } }).commands })
    const dreamy = balanceOf('3')
    expect(played(deep(dreamy), 1)).toEqual(AILMENTS.filter((id) => !dreamy.absent.includes(id)))
    expect(played(deep(delinquent), 1)).toEqual(AILMENTS.filter((id) => !delinquent.absent.includes(id)))
    expect(played(deep(balance), 1)).toEqual(AILMENTS.filter((id) => !balance.absent.includes(id)))
  })

  it('有効なコマンド', () => {
    expect(adviceFor(rough({ behavior: 'threat', alert: 0 }))).toBe('silence')
    expect(adviceFor(rough({ behavior: 'threat', alert: 80 }))).toBe('silence')
    expect(adviceFor(rough({ behavior: 'punch', depth: 40, alert: 80 }))).toBe('observe')
    expect(adviceFor(rough({ behavior: 'stare', alert: 40 }))).toBe('chat')
    expect(adviceFor(rough({ behavior: 'stare', alert: 40, ailments: { conceit: 2 } }))).toBe('hypnosis')
    expect(adviceFor(rough({ behavior: 'question', alert: 40, ailments: { conceit: 2 } }))).toBe('chat')
    // 自慢を催眠で遮ると反発するので、警戒心や慢心にかかわらず雑談
    expect(adviceFor(rough({ behavior: 'boast', alert: 0 }))).toBe('chat')
    expect(adviceFor(rough({ behavior: 'boast', alert: 80 }))).toBe('chat')
    expect(adviceFor(rough({ behavior: 'boast', alert: 30, ailments: { conceit: 2 } }))).toBe('chat')
    // 接近は、慢心の隙があるときが攻めどき
    expect(adviceFor(rough({ behavior: 'approach', alert: 30 }))).toBe('chat')
    expect(adviceFor(rough({ behavior: 'approach', alert: 30, ailments: { conceit: 2 } }))).toBe('hypnosis')
    expect(adviceFor(rough({ behavior: 'approach', alert: 50, ailments: { conceit: 2 } }))).toBe('chat')
    expect(adviceFor(rough({ behavior: 'waver', alert: 30 }))).toBe('hypnosis')
    // 《反発》で上がる分まで見込んで、先に落ち着かせる
    expect(adviceFor(rough({ behavior: 'normal', alert: 30 }))).toBe('hypnosis')
    expect(adviceFor(rough({ behavior: 'normal', alert: 30, ailments: { rebel: 2 } }))).toBe('chat')
  })
})

describe('ぼんやり（キャラクター3）', () => {
  const dreamy = (patch: Partial<GameState> = {}): GameState => ({ ...createGame(balanceOf('3')), hypnotized: true, ...patch })
  const turns = (behavior: Behavior, command: Command, turnsLeft = 10) => {
    const { state, turnsChange } = takeTurn(dreamy({ behavior, turnsLeft }), command, middle)
    return [state.turnsLeft, turnsChange]
  }

  it('空想は観察で残りターンが増える', () => {
    expect(turns('daydream', 'observe')).toEqual([11, 2])
    expect(turns('daydream', 'silence')).toEqual([9, 0])
    expect(turns('normal', 'observe')).toEqual([9, 0])
  })

  it('最後のターンでも、空想を観察すれば時間切れにならない', () => {
    const { state } = takeTurn(dreamy({ behavior: 'daydream', turnsLeft: 1 }), 'observe', middle)
    expect(state).toMatchObject({ turnsLeft: 2, outcome: null })
  })

  it('帰ろうとするのを雑談で引き止めないと、残りターンが減る', () => {
    expect(turns('leave', 'chat')).toEqual([9, 0])
    for (const command of ['hypnosis', 'silence', 'observe'] as const) expect(turns('leave', command)).toEqual([7, -2])
    // 0より下には減らず、時間切れになる
    expect(turns('leave', 'silence', 2)).toEqual([0, -1])
    expect(takeTurn(dreamy({ behavior: 'leave', turnsLeft: 2 }), 'silence', middle).state.outcome).toBe('timeout')
  })

  it('空想や眠気を雑談で邪魔するか、雑談を2回続けると不機嫌になる', () => {
    for (const behavior of ['daydream', 'sleepy'] as const) {
      expect(takeTurn(dreamy({ behavior }), 'chat', middle).gained).toEqual(['sulky'])
    }
    const first = takeTurn(dreamy({ alert: 50 }), 'chat', middle)
    expect(first.gained).toEqual([])
    const chatted = { ...first.state, behavior: 'normal' as const }
    expect(takeTurn(chatted, 'chat', middle).gained).toEqual(['sulky'])
    // 間に別のコマンドを挟めば、残りターンが増えていても続けたことにならない
    const observed = takeTurn({ ...chatted, behavior: 'daydream' }, 'observe', middle).state
    expect(takeTurn({ ...observed, behavior: 'normal' }, 'chat', middle).gained).toEqual([])
  })

  it('不機嫌の間は雑談で警戒心が上がり、沈黙で解除される', () => {
    const sulky = dreamy({ alert: 50, ailments: { sulky: 3 } })
    expect(baseChange(sulky, 'chat').alert).toBe(12)
    expect(takeTurn(sulky, 'observe', middle).state.ailments.sulky).toBe(2)
    expect(takeTurn(sulky, 'silence', middle).state).toMatchObject({ alert: 45, ailments: {} })
  })

  it('興味は沈黙で夢中になり、次の催眠が2倍効いて解除される', () => {
    const { state, gained } = takeTurn(dreamy({ behavior: 'curious' }), 'silence', middle)
    expect(gained).toEqual(['engross'])
    const next = takeTurn({ ...state, behavior: 'normal' }, 'hypnosis', middle)
    expect(next.depthChange).toBe(16)
    expect(next.state.ailments.engross).toBeUndefined()
  })

  it('もたれるは沈黙で催眠が深まる', () => {
    expect(baseChange(dreamy({ behavior: 'lean' }), 'silence')).toEqual({ depth: 6, alert: -5 })
    expect(baseChange(dreamy({ behavior: 'lean' }), 'hypnosis').alert).toBe(7)
  })

  it('有効なコマンド', () => {
    expect(adviceFor(dreamy({ behavior: 'daydream', ailments: { engross: 2 } }))).toBe('observe')
    expect(adviceFor(dreamy({ behavior: 'leave' }))).toBe('chat')
    expect(adviceFor(dreamy({ behavior: 'leave', alert: 50, ailments: { sulky: 2 } }))).toBe('chat')
    // 不機嫌なときに引き止めると負けるなら、残りターンをあきらめる
    expect(adviceFor(dreamy({ behavior: 'leave', alert: 90, ailments: { sulky: 2 } }))).toBe('silence')
    expect(adviceFor(dreamy({ behavior: 'curious' }))).toBe('silence')
    expect(adviceFor(dreamy({ behavior: 'curious', ailments: { engross: 2 } }))).toBe('hypnosis')
    expect(adviceFor(dreamy({ behavior: 'lean', depth: 60 }))).toBe('silence')
    expect(adviceFor(dreamy({ behavior: 'doubt', alert: 30 }))).toBe('chat')
    expect(adviceFor(dreamy({ behavior: 'doubt', alert: 30, ailments: { sulky: 2 } }))).toBe('silence')
    expect(adviceFor(dreamy({ behavior: 'normal', alert: 65, ailments: { sulky: 2 } }))).toBe('silence')
  })
})

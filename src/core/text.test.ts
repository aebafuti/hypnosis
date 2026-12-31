import files from 'virtual:asset-list'
import { describe, expect, it } from 'vitest'
import { balanceOf, BEHAVIORS, behaviorsOf, COMMANDS, REACTION_KEYS } from './balance'
import { CHARACTER_ICONS, CHARACTERS, characterFiles, DEFAULT_CHARACTER, dialogues, faceSets, reactionsOf } from './character'
import { boostText, createLinePicker, createReactionPicker, pickWinLine } from './text'

const allLines = (id: (typeof CHARACTERS)[number]) => {
  const { lines, inner, win } = dialogues[id]
  return [...Object.values(lines).flat(), ...Object.values(inner), ...win]
}

describe.each(CHARACTERS)('キャラクター%s', (id) => {
  it('対局に出るすべての行動に台詞・内心・表情の割り当てがあり、勝利の台詞もある', () => {
    for (const behavior of behaviorsOf(balanceOf(id))) {
      expect(dialogues[id].lines[behavior]?.length, behavior).toBeGreaterThan(0)
      expect(dialogues[id].inner[behavior], behavior).toBeDefined()
      expect(faceSets[id].behaviors[behavior], behavior).not.toBeUndefined()
    }
    expect(dialogues[id].win.length).toBeGreaterThan(0)
  })

  it('IDは重複せず、台詞は30文字以内', () => {
    const lines = allLines(id)
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length)
    for (const line of lines) expect([...line.text].length, line.id).toBeLessThanOrEqual(30)
  })

  it('背景と通常の立ち絵がある', () => {
    expect(files).toContain(characterFiles.background(id))
    expect(files).toContain(characterFiles.body(id))
  })

  it('観察による強化は、倍率ごとに説明がある', () => {
    const { observeBoost, behaviors } = balanceOf(id)
    const boosts = new Set([observeBoost, ...BEHAVIORS.map((behavior) => behaviors[behavior].observeBoost ?? observeBoost)])
    for (const boost of boosts) expect(boostText(boost)?.effect, String(boost)).toContain(`${boost.toFixed(1)}倍`)
    expect(boostText(1)).toBeUndefined()
  })
})

it('キャラクター選択のアイコンがある', () => {
  expect(files).toContain(CHARACTER_ICONS)
})

it('ボイスのファイル名は、どれかの台詞と一致する', () => {
  const known = new Set(CHARACTERS.flatMap((id) => allLines(id).map((line) => characterFiles.voice(id, line.id))))
  const voices = files.filter((file) => file.startsWith('audio/voice/'))
  expect(voices.filter((file) => !known.has(file.replace(/\.\w+$/, '')))).toEqual([])
})

describe('リアクション台詞', () => {
  const rule = { advice: 'chat', reHypnosis: 're001', reObserve: 're004a' } as const

  it('番号で指定すると、そのパターンをどれも使い、同じ台詞を続けない', () => {
    const pick = createReactionPicker('1')
    const patterns = reactionsOf('1').filter((line) => line.id.startsWith('re001')).map((line) => line.id)
    const seen = new Set<string>()
    let previous = ''
    for (let i = 0; i < 100; i++) {
      const { id } = pick(rule, 'hypnosis')!
      if (patterns.length > 1) expect(id).not.toBe(previous)
      seen.add(id)
      previous = id
    }
    expect([...seen].sort()).toEqual(patterns.sort())
  })

  it('パターンまで指定すると、その台詞だけを使う。指定がなければ何も言わない', () => {
    const pick = createReactionPicker('1')
    for (let i = 0; i < 10; i++) expect(pick(rule, 'observe')?.id).toBe('re004a')
    expect(pick(rule, 'chat')).toBeUndefined()
  })

  it('リアクション台詞のあるキャラクターには、対局に出る行動で指定した番号の台詞がすべてある', () => {
    for (const id of CHARACTERS.filter((id) => reactionsOf(id).length > 0)) {
      const balance = balanceOf(id)
      const pick = createReactionPicker(id)
      for (const behavior of behaviorsOf(balance)) {
        const own = balance.behaviors[behavior]
        for (const command of COMMANDS) {
          const key = REACTION_KEYS[command]
          if (own[key] !== undefined) expect(pick(own, command), `${id}: ${behavior}.${key}`).toBeDefined()
        }
      }
    }
  })

  it('表情の名前は、画像か faces.json にある', () => {
    for (const id of CHARACTERS) {
      const assigned = Object.values(faceSets[id].behaviors)
      for (const { id: lineId, face } of reactionsOf(id)) {
        if (!face) continue
        const known = assigned.includes(face) || files.includes(characterFiles.face(id, face))
        expect(known, `${id}: ${lineId} ${face}`).toBe(true)
      }
    }
  })
})

it('勝利の台詞をまんべんなく選ぶ', () => {
  const ids = [0, 0.25, 0.5, 0.99].map((value) => pickWinLine('1', () => value).id)
  expect(ids).toEqual(['035a', '035b', '035c', '035d'])
})

it('同じ台詞を続けて選ばない', () => {
  const pick = createLinePicker(DEFAULT_CHARACTER)
  let previous = ''
  for (let i = 0; i < 100; i++) {
    const { id } = pick('calm')
    expect(id).not.toBe(previous)
    previous = id
  }
})

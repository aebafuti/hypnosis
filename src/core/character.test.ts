import { expect, it } from 'vitest'
import layout from '../data/layout.json'
import { CHARACTERS, layoutOf } from './character'

const { common, ...overrides } = layout.character

it.each(CHARACTERS)('キャラクター%sの立ち絵の配置は、書いた項目だけが共通の値と置き換わる', (id) => {
  expect(layoutOf(id)).toEqual({ ...common, ...overrides[id] })
})

it('layout.json のキャラクターごとの項目名に間違いがない', () => {
  for (const [id, override] of Object.entries(overrides)) {
    expect(CHARACTERS).toContain(id)
    for (const [name, value] of Object.entries(override)) {
      expect(['x', 'y', 'scale'], id).toContain(name)
      expect(value, `${id}.${name}`).toBeTypeOf('number')
    }
  }
})

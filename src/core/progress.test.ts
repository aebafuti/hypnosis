import { beforeEach, expect, it, vi } from 'vitest'
import { CHARACTERS } from './character'
import { canSelectCharacter, isUnlocked, markCleared } from './progress'

beforeEach(() => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  })
  return () => vi.unstubAllGlobals()
})

it('1つ前の番号の相手に勝つと、次の相手を選べる', () => {
  expect(canSelectCharacter()).toBe(false)
  expect(CHARACTERS.filter(isUnlocked)).toEqual(['1'])
  markCleared('1')
  expect(canSelectCharacter()).toBe(true)
  expect(CHARACTERS.filter(isUnlocked)).toEqual(['1', '2'])
  markCleared('2')
  expect(CHARACTERS.filter(isUnlocked)).toEqual(['1', '2', '3'])
})

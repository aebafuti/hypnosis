import { CHARACTERS, DEFAULT_CHARACTER, type CharacterId } from './character'

const clearedKey = (id: CharacterId) => `hypnosis.cleared.${id}`

/** そのキャラクターに一度でも勝ったことがあるか。ブラウザに保存し、次回も引き継ぐ */
export function isCleared(id: CharacterId): boolean {
  return localStorage.getItem(clearedKey(id)) === 'yes'
}

export function markCleared(id: CharacterId): void {
  localStorage.setItem(clearedKey(id), 'yes')
}

/** 対局できる相手か。最初の相手のほかは、1つ前の番号の相手をクリアすると選べる */
export function isUnlocked(id: CharacterId): boolean {
  const previous = CHARACTERS[CHARACTERS.indexOf(id) - 1]
  return previous === undefined || isCleared(previous)
}

/** 初期キャラクターをクリアすると、タイトルで相手を選べるようになる */
export const canSelectCharacter = () => isCleared(DEFAULT_CHARACTER)

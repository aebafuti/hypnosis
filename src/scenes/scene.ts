import type { CharacterId } from '../core/character'
import type { Outcome } from '../core/rules'
import type { Score } from '../ui/score'

/** 失敗したときの結果。勝利はゲーム画面の中で完結する */
export interface GameResult extends Score {
  characterId: CharacterId
  outcome: Exclude<Outcome, 'win'>
}

/** 画面の移動先 */
export interface Navigation {
  /** 相手を省くと、最後に選んだキャラクターのまま */
  title(characterId?: CharacterId): void
  help(): void
  credits(): void
  game(characterId: CharacterId): void
  result(result: GameResult): void
}

export interface Scene {
  element: HTMLElement
  /** 画面に表示された直後に呼ばれる */
  start?(): void
  /** 画面を離れるときに呼ばれる */
  dispose?(): void
}

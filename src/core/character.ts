import faces from '../data/faces.json'
import dialogue from '../data/text/dialogue.json'
import { loadImages } from './assets'
import type { Behavior } from './balance'

/** キャラクターの番号。dialogue.json に番号を足すと増える */
export type CharacterId = keyof typeof dialogue

export interface Line {
  id: string
  text: string
}

/** そのキャラクターに出る行動の分だけ書く。書き忘れは text.test.ts で確かめる */
interface Dialogue {
  lines: Partial<Record<Behavior, Line[]>>
  inner: Partial<Record<Behavior, Line>>
  win: Line[]
}

/** 使う表情のファイル名。先頭の番号は付けない。何も重ねないなら null */
interface Faces {
  behaviors: Partial<Record<Behavior, string | null>>
  complete: string | null
  leave: string | null
  /** 通常と違う立ち絵を使うとき。charaNb.png なら "b" */
  bodies: { behaviors: Partial<Record<Behavior, string>>; complete: string }
}

export const dialogues: Record<CharacterId, Dialogue> = dialogue
export const faceSets: Record<CharacterId, Faces> = faces

export const CHARACTERS = Object.keys(dialogue) as CharacterId[]
/** 最初の相手。クリアすると、ほかの相手も選べるようになる */
export const DEFAULT_CHARACTER: CharacterId = '1'

/** キャラクターごとの素材の場所。ファイル名の付け方はここだけで決める */
export const characterFiles = {
  background: (id: CharacterId) => `images/background/background${id}.png`,
  /** 立ち絵。a は通常。ほかの使い道は faces.json の bodies で決め、画像がなければ a を使う */
  body: (id: CharacterId, variant = 'a') => `images/character/chara${id}${variant}.png`,
  face: (id: CharacterId, name: string) => `images/face/${id}_${name}.png`,
  /** 拡張子は付けない */
  voice: (id: CharacterId, lineId: string) => `audio/voice/${id}_${lineId}`,
}

/** キャラクター選択のアイコン。全員分を1枚に、左から番号順に並べる */
export const CHARACTER_ICONS = 'images/icons/charaIcons.png'

const loading = new Map<CharacterId, Promise<void>>()

/** そのキャラクターの画像だけを読み込む。2回目からは何もしない */
export function loadCharacter(id: CharacterId): Promise<void> {
  let loaded = loading.get(id)
  if (!loaded) {
    const { behaviors, complete, leave, bodies } = faceSets[id]
    const faceNames = new Set([...Object.values(behaviors), complete, leave].filter((name) => name !== null))
    loaded = loadImages([
      characterFiles.background(id),
      ...['a', ...new Set([...Object.values(bodies.behaviors), bodies.complete])].map((name) => characterFiles.body(id, name)),
      ...[...faceNames].map((name) => characterFiles.face(id, name)),
    ])
    loading.set(id, loaded)
  }
  return loaded
}

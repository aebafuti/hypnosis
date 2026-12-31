import faces from '../data/faces.json'
import layout from '../data/layout.json'
import dialogue from '../data/text/dialogue.json'
import { loadImages } from './assets'
import { REACTION_KEYS, type Behavior, type ReactionKey } from './balance'

/** キャラクターの番号。dialogue.json に番号を足すと増える */
export type CharacterId = keyof typeof dialogue

export interface Line {
  id: string
  text: string
}

/** コマンドを受けたときの台詞 */
export interface Reaction extends Line {
  /** 言っている間だけ変える表情。書き方は faces.json と同じ。なければ変えない */
  face?: string
}

/** そのキャラクターに出る行動の分だけ書く。書き忘れは text.test.ts で確かめる */
interface Dialogue {
  /** リアクション台詞のどれを使うかは、balance.json の行動ごとに番号で決める */
  lines: Partial<Record<Behavior, Line[]>> & Partial<Record<ReactionKey, Reaction[]>>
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

/** そのキャラクターのリアクション台詞すべて */
export const reactionsOf = (id: CharacterId): Reaction[] =>
  Object.values(REACTION_KEYS).flatMap((key) => dialogues[id].lines[key] ?? [])

export const CHARACTERS = Object.keys(dialogue) as CharacterId[]
/** 最初の相手。クリアすると、ほかの相手も選べるようになる */
export const DEFAULT_CHARACTER: CharacterId = '1'

const { common: commonLayout, ...layoutOverrides } = layout.character
/** キャラクターごとに変えられる、立ち絵の位置と拡大率。width と height は画像の大きさなので変えられない */
export type CharacterLayout = Partial<Pick<typeof commonLayout, 'x' | 'y' | 'scale'>>

/** そのキャラクターの立ち絵の配置。layout.json の番号の項目に書かれていなければ共通の値 */
export const layoutOf = (id: CharacterId): typeof commonLayout => ({
  ...commonLayout,
  ...(layoutOverrides as Partial<Record<CharacterId, CharacterLayout>>)[id],
})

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
    const reactionFaces = reactionsOf(id).map((line) => line.face ?? null)
    const faceNames = new Set([...Object.values(behaviors), ...reactionFaces, complete, leave].filter((name) => name !== null))
    loaded = loadImages([
      characterFiles.background(id),
      ...['a', ...new Set([...Object.values(bodies.behaviors), bodies.complete])].map((name) => characterFiles.body(id, name)),
      ...[...faceNames].map((name) => characterFiles.face(id, name)),
    ])
    loading.set(id, loaded)
  }
  return loaded
}

import './core/transfer'
import '@fontsource/noto-serif-jp/700.css'
import './styles/main.css'
import { assetUrl, loadIcons } from './core/assets'
import { characterFiles, DEFAULT_CHARACTER, loadCharacter, type CharacterId } from './core/character'
import { setupStage } from './core/stage'
import { allText, ui } from './core/text'
import { creditsScene } from './scenes/credits'
import { gameScene } from './scenes/game'
import { helpScene } from './scenes/help'
import { resultScene } from './scenes/result'
import type { Navigation, Scene } from './scenes/scene'
import { titleScene } from './scenes/title'

const stage = document.querySelector<HTMLElement>('#stage')!
setupStage(stage)
document.title = ui.title.name

/** 途中で書体が変わらないよう、ゲームで使う文字を先に読み込む。失敗しても代わりの書体で遊べる */
async function loadFont(): Promise<void> {
  await document.fonts.load('700 32px "Noto Serif JP"', allText).catch(() => console.warn('フォントを読み込めませんでした'))
}

/** 背景を、そのキャラクターのものに変える */
function setBackground(id: CharacterId): void {
  stage.style.backgroundImage = `url("${assetUrl(characterFiles.background(id))}")`
}

let current: Scene | null = null
/** タイトルで選んでいる相手 */
let selected = DEFAULT_CHARACTER
/** 画面を変えるたびに増やす。読み込みを待つ間に別の操作をしたら、前の移動を取り消すため */
let moves = 0

function show(scene: Scene): void {
  moves++
  current?.dispose?.()
  current = scene
  stage.replaceChildren(scene.element)
  scene.start?.()
}

/** そのキャラクターの画像を読み込んでから、背景ごと画面を変える */
async function showWith(id: CharacterId, createScene: () => Scene): Promise<void> {
  const move = ++moves
  await loadCharacter(id)
  if (move !== moves) return
  selected = id
  setBackground(id)
  show(createScene())
}

const go: Navigation = {
  title: (characterId = selected) => void showWith(characterId, () => titleScene(go, characterId)),
  help: () => show(helpScene(go)),
  credits: () => show(creditsScene(go)),
  game: (characterId) => void showWith(characterId, () => gameScene(go, characterId)),
  result: (result) => show(resultScene(go, result)),
}

await Promise.all([loadIcons(), loadCharacter(DEFAULT_CHARACTER), loadFont()])
go.title()

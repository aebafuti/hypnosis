import { sound } from '../audio/sound'
import { balanceOf, type Command } from '../core/balance'
import { characterFiles, dialogues, type CharacterId, type Line, type Reaction } from '../core/character'
import { markCleared } from '../core/progress'
import { adviceFor, createGame, takeTurn, type Outcome, type TurnResult } from '../core/rules'
import { createLinePicker, createReactionPicker, fill, pickWinLine, ui } from '../core/text'
import { Timeline } from '../core/timeline'
import { AilmentList } from '../ui/ailments'
import { Bubble } from '../ui/bubble'
import { menuButton } from '../ui/button'
import { Character } from '../ui/character'
import { CommandBar } from '../ui/commandBar'
import { el } from '../ui/dom'
import { flashCommand, flashScreen, heartShower, shakeScreen, toast } from '../ui/effects'
import { createHelpButton, openHelp } from '../ui/help'
import { InsightPanel } from '../ui/insight'
import { scoreList, type Score } from '../ui/score'
import { createSoundButton } from '../ui/soundButton'
import { StatusPanel } from '../ui/status'
import type { Navigation, Scene } from './scene'

/** 警戒心がこれ以上上がったら、立ち絵を震わせる */
const SHAKE_ALERT = 20
/** リアクション台詞を読めるように、変動を見せる時間を延ばす */
const REACTION_TIME = 1200

export function gameScene(go: Navigation, characterId: CharacterId): Scene {
  const balance = balanceOf(characterId)
  let state = createGame(balance)
  let disposed = false

  const pickLine = createLinePicker(characterId)
  const pickReaction = createReactionPicker(characterId)
  const timeline = new Timeline()
  const character = new Character(characterId)
  const status = new StatusPanel()
  const ailments = new AilmentList()
  const insight = new InsightPanel()
  const bubble = new Bubble()
  const commands = new CommandBar((command) => void play(command))
  const hud = el('div', {
    class: 'hud',
    children: [
      status.element,
      insight.element,
      ailments.element,
      bubble.element,
      commands.element,
      createSoundButton(),
      createHelpButton(showHelp),
    ],
  })
  const element = el('main', { class: 'scene game-scene', children: [character.element, hud] })
  element.addEventListener('pointerdown', () => timeline.skip())

  const speak = (line: Line, options?: { echo: boolean }) => sound.playVoice(characterFiles.voice(characterId, line.id), options)

  /** 対局を続けたまま、遊び方を重ねて表示する。決着がついた後は、演出の邪魔になるため開かない */
  function showHelp(): void {
    if (state.outcome) return
    // キーボードで開いたときも、裏で演出が進まないように早送りする
    timeline.skip()
    openHelp(element)
  }

  function startTurn(): void {
    const line = pickLine(state.behavior)
    status.setTurns(state.turnsLeft)
    ailments.set(state)
    character.setBehavior(state.behavior)
    bubble.say(line.text)
    const spoken = speak(line)

    if (state.revealed) {
      const inner = dialogues[characterId].inner[state.behavior]!
      insight.show(state.behavior, inner.text)
      commands.setAdvice(adviceFor(state))
      void spoken.then((completed) => completed && speak(inner, { echo: true }))
    }
    commands.setEnabled(true)
    timeline.end()
  }

  async function play(command: Command): Promise<void> {
    if (timeline.busy || state.outcome) return
    timeline.begin()
    commands.setEnabled(false)
    commands.setAdvice(null)
    insight.hide()
    ailments.close()
    sound.stopVoice()
    sound.playSe('se_tap')
    sound.playSe(`se_${command}`)
    flashCommand(element, command)
    await timeline.wait(450)

    const wasCalm = state.alert < balance.awakeAlert
    // 次の行動に変わる前に、コマンドを受けた行動から選ぶ
    const reaction = pickReaction(balance.behaviors[state.behavior], command)
    const result = takeTurn(state, command)
    state = result.state
    await showChanges(command, result, wasCalm, reaction)
    if (disposed) return

    if (state.outcome) await finish(state.outcome)
    else startTurn()
  }

  async function showChanges(command: Command, result: TurnResult, wasCalm: boolean, reaction?: Reaction): Promise<void> {
    const { depthChange, alertChange, endDepthChange, endAlertChange, turnsChange, gained, attack } = result
    if (attack) showAttack(attack)
    if (reaction) bubble.say(reaction.text)
    if (reaction?.face) character.showFace(reaction.face)
    const spoken = reaction && speak(reaction)
    status.depth.set(state.depth - endDepthChange)
    status.depth.showChange(depthChange)
    status.alert.set(state.alert - endAlertChange)
    status.alert.showChange(alertChange)
    if (alertChange >= SHAKE_ALERT) character.react('shake')
    else if (command === 'hypnosis' && depthChange > 0) character.react('sway')
    const warned = state.alert - endAlertChange >= balance.awakeAlert
    if (wasCalm && warned) sound.playSe('se_warning')
    await timeline.wait(reaction ? REACTION_TIME : attack ? 1000 : 750)

    if (endDepthChange !== 0 || endAlertChange !== 0) {
      status.depth.set(state.depth)
      status.alert.set(state.alert)
      if (endDepthChange !== 0) status.depth.showChange(endDepthChange)
      if (endAlertChange !== 0) status.alert.showChange(endAlertChange)
      if (wasCalm && !warned && state.alert >= balance.awakeAlert) sound.playSe('se_warning')
      await timeline.wait(600)
    }

    if (turnsChange !== 0) {
      const more = turnsChange > 0
      status.setTurns(state.turnsLeft)
      sound.playSe(more ? 'se_buff' : 'se_debuff')
      toast(element, fill(more ? ui.game.turnsUp : ui.game.turnsDown, { turns: Math.abs(turnsChange) }), more)
      await timeline.wait(900)
    }

    for (const id of gained) {
      const { good } = balance.ailments[id]
      sound.playSe(good ? 'se_buff' : 'se_debuff')
      toast(element, fill(ui.game.gained, { name: ui.ailments[id].name }), good)
      await timeline.wait(900)
    }
    // 次の台詞で、リアクションのボイスが途切れないようにする
    if (spoken) await timeline.waitFor(spoken)
  }

  function showAttack(attack: 'hit' | 'evaded'): void {
    const evaded = attack === 'evaded'
    sound.playSe(evaded ? 'se_evasion' : 'se_blow')
    if (evaded) flashScreen(element)
    else shakeScreen()
    toast(element, ui.game[attack], evaded)
  }

  async function finish(outcome: Outcome): Promise<void> {
    // 時間切れは0。それ以外は、決着したターンを使い切ったものとして数える
    const turnsLeft = outcome === 'timeout' ? 0 : state.turnsLeft - 1
    status.setTurns(turnsLeft)
    bubble.hide()
    hud.classList.add('finished')
    sound.playSe(outcome === 'win' ? 'se_win' : 'se_lose')

    const score = { depth: state.depth, alert: state.alert, turnsLeft }
    if (outcome === 'win') {
      markCleared(characterId)
      showVictory(score)
      return
    }
    character.leave(outcome === 'alert' ? 'angry' : 'calm')
    await timeline.wait(1600)
    if (!disposed) go.result({ characterId, outcome, ...score })
  }

  function showVictory(score: Score): void {
    character.complete()
    const line = pickWinLine(characterId)
    const speech = new Bubble()
    // ボタンは演出の後に現れる（連打で演出を飛ばしてしまわないようにする）
    const victory = el('div', {
      class: 'victory',
      children: [
        el('h1', { text: ui.game.complete }),
        scoreList(score),
        el('div', {
          class: 'menu-row',
          children: [menuButton(ui.result.retry, () => go.game(characterId), 'primary'), menuButton(ui.common.back, go.title)],
        }),
      ],
    })
    element.append(el('div', { class: 'pink-veil' }), heartShower(), speech.element, victory)
    speech.say(line.text)
    void speak(line)
  }

  return {
    element,
    start: startTurn,
    dispose() {
      disposed = true
      sound.stopVoice()
    },
  }
}

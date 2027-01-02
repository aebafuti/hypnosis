import { assetUrl, hasAsset } from '../core/assets'
import type { Behavior } from '../core/balance'
import { characterFiles, faceSets, layoutOf, type CharacterId } from '../core/character'
import { el, image, place, replay } from './dom'

const POSES: Partial<Record<Behavior, string>> = {
  stare: 'near',
  curious: 'near',
  approach: 'close',
  lean: 'close',
  sleepy: 'lean',
  blank: 'lean',
}

/** 立ち絵。表情は同じ大きさの画像を上に重ねる */
export class Character {
  readonly element: HTMLElement
  private body: HTMLImageElement
  private face: HTMLImageElement
  private pose: HTMLElement
  private reaction: HTMLElement

  constructor(private readonly id: CharacterId) {
    this.body = image(characterFiles.body(id), 'chara-image')
    this.face = image(characterFiles.body(id), 'chara-image')
    this.face.hidden = true
    // 揺れ・姿勢・呼吸を同時に動かせるよう、要素を分ける
    const breath = el('div', { class: 'chara-layer chara-breath', children: [this.body, this.face] })
    this.pose = el('div', { class: 'chara-layer chara-pose', children: [breath] })
    this.reaction = el('div', { class: 'chara-layer', children: [this.pose] })
    this.element = el('div', { class: 'chara', children: [this.reaction] })
    const layout = layoutOf(id)
    place(this.element, layout)
    this.element.style.scale = String(layout.scale)
  }

  setBehavior(behavior: Behavior): void {
    const { behaviors, bodies } = faceSets[this.id]
    this.setBody(bodies.behaviors[behavior])
    this.setFace(behaviors[behavior] ?? null)
    this.pose.dataset.pose = POSES[behavior] ?? ''
  }

  /** 表情だけを一時的に変える。次の行動か決着で元に戻る */
  showFace(name: string): void {
    this.setFace(name)
  }

  react(kind: 'sway' | 'shake'): void {
    this.reaction.classList.remove('sway', 'shake')
    replay(this.reaction, kind)
  }

  /** 催眠が完了した姿にする */
  complete(): void {
    this.setBody(faceSets[this.id].bodies.complete)
    this.setFace(faceSets[this.id].complete)
    // 揺れや傾きの途中で決着しても、傾いたまま差し替わらないよう、すぐにまっすぐに戻す
    this.reaction.classList.remove('sway', 'shake')
    this.pose.style.transition = 'none'
    this.pose.dataset.pose = ''
  }

  /** 立ち絵と表情を平常に戻して立ち去る */
  leave(kind: 'angry' | 'calm'): void {
    this.setBody()
    this.setFace(faceSets[this.id].leave)
    this.element.classList.add(`leave-${kind}`)
  }

  /** 画像がまだなければ、通常の立ち絵にする */
  private setBody(variant?: string): void {
    const path = characterFiles.body(this.id, variant)
    const url = assetUrl(hasAsset(path) ? path : characterFiles.body(this.id))
    if (this.body.getAttribute('src') !== url) this.body.src = url
  }

  private setFace(name: string | null): void {
    const path = name && characterFiles.face(this.id, name)
    this.face.hidden = !path || !hasAsset(path)
    if (path && !this.face.hidden) this.face.src = assetUrl(path)
  }
}

import { assetUrl, hasAsset } from '../core/assets'

const STORAGE_KEY = 'hypnosis.sound'
const VOLUME = { bgm: 0.45, se: 0.7, voice: 1 }
/** 先にあるものを優先する。再生できない形式なら次を試す */
const FORMATS = ['ogg', 'mp3']
/** ボイスの再生中にBGMを下げる割合 */
const DUCKING = 0.5

/** BGM・SE・ボイスの再生。ファイルがまだない音は何もせずに飛ばす */
class Sound {
  enabled = localStorage.getItem(STORAGE_KEY) !== 'off'

  private context: AudioContext | null = null
  private gains!: Record<keyof typeof VOLUME, GainNode>
  private buffers = new Map<string, Promise<AudioBuffer | null>>()
  private bgmRequested = false
  private bgmStarted = false
  private voice: { source: AudioBufferSourceNode; finish: () => void } | null = null
  private voiceRequest = 0

  constructor() {
    // ブラウザは、利用者が画面に触れるまで音を鳴らせない
    for (const type of ['pointerup', 'keydown']) addEventListener(type, () => this.resume(), { capture: true })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.context?.suspend()
      else if (this.context) this.resume()
    })
  }

  toggle(): boolean {
    this.enabled = !this.enabled
    localStorage.setItem(STORAGE_KEY, this.enabled ? 'on' : 'off')
    if (this.enabled) {
      this.resume()
    } else {
      this.stopVoice()
      void this.context?.suspend()
    }
    return this.enabled
  }

  /** BGMを始める。音声がOFFなら、ONにしたときに鳴り始める。すでに鳴っていれば何もしない */
  playBgm(): void {
    this.bgmRequested = true
    this.resume()
  }

  playSe(name: string): void {
    void this.start(`audio/se/${name}`, this.gains?.se)
  }

  /** path は拡張子を除いたもの。再生が最後まで終わると true。途中で止めた場合や音がない場合は false */
  async playVoice(path: string, options: { echo?: boolean } = {}): Promise<boolean> {
    this.stopVoice()
    const request = this.voiceRequest
    const buffer = await this.load(path)
    if (!buffer || request !== this.voiceRequest || !this.playable) return false

    const context = this.context!
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(this.gains.voice)
    if (options.echo) this.addEcho(source)
    this.gains.bgm.gain.setTargetAtTime(VOLUME.bgm * DUCKING, context.currentTime, 0.1)

    return new Promise((resolve) => {
      const finish = (completed: boolean) => {
        if (this.voice?.source === source) this.voice = null
        this.gains.bgm.gain.setTargetAtTime(VOLUME.bgm, context.currentTime, 0.3)
        resolve(completed)
      }
      this.voice = { source, finish: () => finish(false) }
      source.onended = () => finish(true)
      source.start()
    })
  }

  stopVoice(): void {
    this.voiceRequest++
    if (!this.voice) return
    const { source, finish } = this.voice
    source.onended = null
    source.stop()
    finish()
  }

  private get playable(): boolean {
    return this.enabled && this.context?.state === 'running'
  }

  private resume(): void {
    if (!this.enabled) return
    this.context ??= this.createContext()
    if (this.context.state !== 'running') void this.context.resume()
    if (this.bgmRequested) void this.startBgm()
  }

  private createContext(): AudioContext {
    const context = new AudioContext()
    const gain = (volume: number) => {
      const node = context.createGain()
      node.gain.value = volume
      node.connect(context.destination)
      return node
    }
    this.gains = { bgm: gain(VOLUME.bgm), se: gain(VOLUME.se), voice: gain(VOLUME.voice) }
    return context
  }

  private async startBgm(): Promise<void> {
    if (this.bgmStarted) return
    this.bgmStarted = true
    const buffer = await this.load('audio/bgm/bgm_main')
    if (!buffer) return
    const source = this.context!.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(this.gains.bgm)
    source.start()
  }

  private async start(path: string, output: AudioNode | undefined): Promise<void> {
    if (!output) return
    const buffer = await this.load(path)
    if (!buffer || !this.playable) return
    const source = this.context!.createBufferSource()
    source.buffer = buffer
    source.connect(output)
    source.start()
  }

  /** path は拡張子を除いたもの */
  private load(path: string): Promise<AudioBuffer | null> {
    const context = this.context
    if (!context) return Promise.resolve(null)
    let buffer = this.buffers.get(path)
    if (!buffer) {
      buffer = this.decode(context, path)
      this.buffers.set(path, buffer)
    }
    return buffer
  }

  private async decode(context: AudioContext, path: string): Promise<AudioBuffer | null> {
    for (const file of FORMATS.map((format) => `${path}.${format}`).filter(hasAsset)) {
      try {
        const response = await fetch(assetUrl(file))
        return await context.decodeAudioData(await response.arrayBuffer())
      } catch {
        console.warn(`音声を読み込めませんでした: ${file}`)
      }
    }
    return null
  }

  /** 内心のボイスを台詞と区別するための響き */
  private addEcho(source: AudioNode): void {
    const context = this.context!
    const delay = context.createDelay()
    const feedback = context.createGain()
    delay.delayTime.value = 0.18
    feedback.gain.value = 0.35
    source.connect(delay)
    delay.connect(feedback).connect(delay)
    feedback.connect(this.gains.voice)
  }
}

export const sound = new Sound()

import layout from '../data/layout.json'

/** ステージを縦横比を保ったまま画面中央に収める */
export function setupStage(stage: HTMLElement): void {
  const { width, height } = layout.canvas
  stage.style.width = `${width}px`
  stage.style.height = `${height}px`

  const fit = () => {
    // innerWidth は、スマホではステージの大きさにつられて広がるため使わない
    const { clientWidth, clientHeight } = document.body
    const scale = Math.min(clientWidth / width, clientHeight / height)
    const x = (clientWidth - width * scale) / 2
    const y = (clientHeight - height * scale) / 2
    stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
    // 画面を揺らす幅を、表示の大きさに合わせる
    stage.style.setProperty('--scale', String(scale))
  }
  new ResizeObserver(fit).observe(document.body)
  fit()
}

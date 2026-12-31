import { ui } from '../core/text'
import { menuButton } from '../ui/button'
import { el } from '../ui/dom'
import { listenDismiss, windowPanel } from '../ui/window'
import type { Navigation, Scene } from './scene'

/** タイトルから移動する、文章だけの画面。枠の外を押してもタイトルに戻る */
export function pageScene(go: Navigation, title: string, content: HTMLElement[]): Scene {
  const back = () => go.title()
  const panel = windowPanel(title, content)
  const backButton = menuButton(ui.common.back, back)
  return {
    element: el('main', { class: 'scene page-scene', children: [panel, backButton] }),
    dispose: listenDismiss([panel, backButton], back),
  }
}

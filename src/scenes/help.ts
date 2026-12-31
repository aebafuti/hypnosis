import { ui } from '../core/text'
import { helpContent } from '../ui/help'
import { pageScene } from './page'
import type { Navigation, Scene } from './scene'

export const helpScene = (go: Navigation): Scene => pageScene(go, ui.help.title, helpContent())

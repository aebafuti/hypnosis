import { readdirSync } from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const ASSETS = path.resolve(import.meta.dirname, 'public/assets')

/**
 * public/assets にあるファイルの一覧を virtual:asset-list として渡す。
 * まだ用意していない音声や表情を読み込まずに済み、ファイルを置くだけで使われるようになる。
 */
function assetList(): Plugin {
  const id = 'virtual:asset-list'
  const resolvedId = `\0${id}`
  return {
    name: 'asset-list',
    resolveId: (source) => (source === id ? resolvedId : undefined),
    load(loadId) {
      if (loadId !== resolvedId) return
      const files = readdirSync(ASSETS, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => path.relative(ASSETS, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
      return `export default ${JSON.stringify(files)}`
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.replaceAll('\\', '/').includes('/public/assets/')) return
        const module = server.moduleGraph.getModuleById(resolvedId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

export default defineConfig({
  // サブディレクトリに置いても動くよう相対パスで出力する
  base: './',
  plugins: [assetList()],
  // 同じWi-Fi内のスマホから実機確認できるようにする
  server: { host: true },
})

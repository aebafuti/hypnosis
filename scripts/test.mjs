// Windowsでドライブ文字が小文字（d:）のまま起動すると、Vitestが二重に読み込まれて失敗する。
// 実際の表記に直してから起動する。
import { realpathSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const cwd = realpathSync.native(process.cwd())
const args = ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)]
process.exit(spawnSync(process.execPath, args, { cwd, stdio: 'inherit' }).status ?? 1)

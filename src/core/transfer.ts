/**
 * 旧URL（GitHub Pages）の転送ページから、クリア記録と音声の設定を受け取る。
 * 保存先はURLごとに分かれているため、転送ページ（redirect/index.html）がURLの # の後ろに付けて渡してくる。
 * 音声の設定は読み込み時に使われるので、main.ts の最初で読み込むこと。
 */
const ACCEPTED = /^hypnosis\.(cleared\.\d+=yes|sound=(on|off))$/

const received = [...new URLSearchParams(location.hash.slice(1))].filter(([key, value]) => ACCEPTED.test(`${key}=${value}`))

for (const [key, value] of received) {
  // こちらで遊んだ記録や設定がすでにあれば、そちらを優先する
  if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
}
if (received.length > 0) history.replaceState(null, '', location.pathname + location.search)

export {}

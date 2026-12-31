import files from 'virtual:asset-list'

const available = new Set(files)

/** public/assets 以下のファイルのURLを返す */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}assets/${path}`
}

/** 用意されていない素材なら false */
export function hasAsset(path: string): boolean {
  return available.has(path)
}

/** 表示の途中で画像が遅れて出ないよう、先に読み込む。まだない画像は飛ばす */
export async function loadImages(paths: string[]): Promise<void> {
  await Promise.all(
    paths.filter(hasAsset).map((path) => {
      const image = new Image()
      image.src = assetUrl(path)
      return image.decode().catch(() => console.warn(`画像を読み込めませんでした: ${path}`))
    }),
  )
}

/** どの画面でも使うアイコン */
export const loadIcons = () => loadImages(files.filter((file) => /^images\/icons\/(icon_|charaIcons)/.test(file)))

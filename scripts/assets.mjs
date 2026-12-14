import { basename } from 'node:path'
import { readFile } from 'node:fs/promises'

/** 將來源 GLB 和展品封面轉成部署用檔案。資料夾裡保留原檔。 */
export function studioAssets() {
  let building = false
  return {
    name: 'studio-assets',
    enforce: 'pre',
    configResolved(config) {
      building = config.command === 'build'
    },
    async load(id) {
      if (!/\.(glb|webp)\?studio$/.test(id)) return
      const file = id.split('?')[0]
      this.addWatchFile(file)
      const name = basename(file)
      const model = file.endsWith('.glb')
      if (!building) {
        return (
          'import url from ' +
          JSON.stringify('./' + name + '?url') +
          '\nexport default ' +
          (model ? 'url' : '{src:url}')
        )
      }
      const contents = await readFile(file)
      const url = (source, output = name) => {
        const ref = this.emitFile({ type: 'asset', name: output, source })
        return 'import.meta.ROLLUP_FILE_URL_' + ref
      }
      if (model) {
        const { optimizeModel } = await import('./optimize.mjs')
        const packed = await optimizeModel(contents)
        if (packed.length < contents.length)
          this.info(name + ' ' + contents.length + ' → ' + packed.length + ' bytes')
        return 'export default ' + url(packed)
      }
      const { default: sharp } = await import('sharp')
      const metadata = await sharp(contents).metadata()

      const src = url(contents)
      if (metadata.pages > 1) return 'export default {src:' + src + '}'
      const hero = name === 'hero.webp'
      const candidates = []
      for (const width of hero ? [1440] : [640, 896]) {
        if (metadata.width <= width) continue
        const small = await sharp(contents).resize(width).webp({ quality: 88 }).toBuffer()
        if (small.length >= contents.length) continue
        const preview = url(small, name.replace('.webp', '-' + width + '.webp'))
        candidates.push(preview + '+" ' + width + 'w"')
      }
      const fields = ['src:' + src]
      if (candidates.length) {
        candidates.push(src + '+" ' + metadata.width + 'w"')
        fields.push('srcSet:[' + candidates.join(',') + '].join(", ")')
      }
      // 窄螢幕的橫幅至多 1.45:1，先依 CSS 的焦點裁掉不會顯示的左右兩側。
      if (hero && metadata.width > metadata.height * 1.5) {
        const width = Math.ceil(metadata.height * 1.5)
        const left = Math.round((metadata.width - width) * 0.77)
        const mobile = await sharp(contents)
          .extract({ left, top: 0, width, height: metadata.height })
          .webp({ quality: 90 })
          .toBuffer()
        if (mobile.length < contents.length) fields.push('mobile:' + url(mobile, 'hero-mobile.webp'))
      }
      return 'export default {' + fields.join(',') + '}'
    },
  }
}

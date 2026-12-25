// Writes dist/sw.js, the worker that opens the site with no internet.

import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

interface Build {
  /** false: the worker removes itself from every browser that has it */
  on: boolean
  /** The page, exactly as it was built with these files */
  html: string
  /** What the site can't start without: kept at once */
  files: string[]
  /** Kept once they have been seen */
  pictures: string[]
}

/** The text of the worker. It changes with every build that changes the site, so browsers take the new one. */
export function worker({ on, html, files, pictures }: Build): string {
  const source = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
  const version = createHash('sha256')
    .update(JSON.stringify([source, on, html, files, pictures]))
    .digest('hex')
    .slice(0, 12)
  return source.replace('__BUILD__', () => JSON.stringify({ on, version, html, files, pictures }))
}

/** To take the worker away again: `offline({ on: false })`. Leaving the plugin out would leave it in the browsers. */
export function offline({ on = true } = {}): Plugin {
  let base = '/'
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (config) => void (base = config.base),
    writeBundle({ dir }, bundle) {
      const page = bundle['index.html']
      if (!dir || page?.type !== 'asset') return this.error('The offline worker needs the built page.')
      const names = Object.keys(bundle).filter((f) => f !== 'index.html')
      const code = names.filter((f) => /\.(js|css)$/.test(f))
      const at = (list: string[]) => list.map((f) => base + f)
      writeFileSync(
        join(dir, 'sw.js'),
        worker({
          on,
          html: String(page.source),
          files: at([...code, 'favicon.svg']),
          pictures: at(names.filter((f) => !code.includes(f))),
        }),
      )
    },
  }
}

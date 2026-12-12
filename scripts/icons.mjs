// Renders scripts/icon.svg into the PNG icons the PWA manifest and iOS need.
// Usage: npm run icons
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const svg = await readFile(new URL('./icon.svg', import.meta.url), 'utf8')
const browser = await chromium.launch({ channel: 'chrome' })

const outputs = [
  ['public/icon-192.png', 192],
  ['public/icon-512.png', 512],
  ['public/icon-maskable-512.png', 512],
  ['public/apple-touch-icon.png', 180],
]

for (const [path, size] of outputs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  )
  await page.screenshot({ path, omitBackground: false })
  await page.close()
  console.log(`Saved ${path}`)
}
await browser.close()

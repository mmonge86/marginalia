// Captures docs/screenshot.png with the sample shelf loaded.
// Usage: npm run dev (in another terminal), then npm run screenshot [url]
import { chromium } from 'playwright-core'

const url = process.argv[2] ?? 'http://localhost:5173'
const browser = await chromium.launch({ channel: 'chrome' })
// A fresh context has an empty IndexedDB, so the welcome screen shows first.
const page = await browser.newPage({
  viewport: { width: 1440, height: 1120 },
  deviceScaleFactor: 2,
})

await page.goto(url)
await page.getByRole('button', { name: 'Try a sample shelf' }).click()
await page.getByRole('button', { name: /^Dracula/ }).click()
await page.locator('.card').first().waitFor()
await page.evaluate(() => document.fonts.ready)
// Let the toast fade and the cards finish their entrance.
await page.waitForTimeout(5600)

await page.screenshot({ path: 'docs/screenshot.png' })
await browser.close()
console.log('Saved docs/screenshot.png')

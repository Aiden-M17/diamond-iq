import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

const files = { short: readFileSync('e2e/fixtures/short.webm'), long: readFileSync('e2e/fixtures/long.webm') }
/** Tests never load third-party film. A generated pattern stands in for it, with byte ranges so seeking works. */
export async function film(page: Page, mode: 'ok' | 'fail' = 'ok') {
  await page.context().route('https://upload.wikimedia.org/**', async route => {
    if (mode === 'fail') return route.fulfill({ status: 404, body: '' })
    const body = route.request().url().includes('Samanes') || route.request().url().includes('Liga') ? files.long : files.short; const m = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? ''); const a = m ? Number(m[1]) : 0, b = m?.[2] ? Number(m[2]) : body.length - 1
    return route.fulfill({ status: 206, headers: { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${b}/${body.length}`, 'content-length': String(b - a + 1) }, body: body.subarray(a, b + 1) })
  })
}
export function watch(page: Page) { const bad: string[] = []; page.on('pageerror', e => bad.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/404|ERR_|favicon/.test(m.text())) bad.push(m.text()) }); return bad }
/** Answers whatever question is on screen, then submits. `n` varies the choices. */
export async function reply(page: Page, n: number) {
  const main = page.locator('main'); const use = main.getByRole('button', { name: 'Use this frame' }); if (await use.count()) { await use.click() }
  for (let guard = 0; guard < 8; guard++) { const branch = main.locator('button.opt'); if (await branch.count()) { await branch.nth(n % (await branch.count())).click(); continue } const open = main.locator('fieldset.opts:not(:has(input:checked)):visible'); if (!(await open.count())) break; const opts = open.first().locator('label'); await opts.nth(n % (await opts.count())).click() }
  await page.waitForTimeout(360); await main.getByRole('button', { name: ['Unsure', 'Fairly sure', 'Confident'][n % 3]!, exact: true }).click()
}
export async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0) }

import { expect, test } from '@playwright/test'
import { film, reply, watch } from './helpers.ts'

test('a new player finishes the whole 80-question assessment through the screen', async ({ page }) => {
  test.setTimeout(240_000); const bad = watch(page); await film(page); await page.goto('')
  await page.getByRole('link', { name: 'Start on this device' }).click()
  await page.getByRole('button', { name: 'Continue to the assessment' }).click(); await expect(page.getByRole('alert')).toContainText('nickname')
  await page.getByLabel('Nickname').fill('Lefty'); await page.getByRole('button', { name: 'Pitcher' }).click(); await page.getByRole('group', { name: 'Goals' }).getByRole('button', { name: 'Hitting' }).click(); await page.getByRole('button', { name: 'Continue to the assessment' }).click()
  await page.getByRole('button', { name: 'Start question 1' }).click(); const main = page.locator('main'); let n = 0, breaks = 0, skipped = 0
  for (let guard = 0; guard < 120; guard++) {
    await expect(main.locator('.commit, .btn.pri').first()).toBeVisible(); if (await main.getByRole('button', { name: 'See my results' }).count()) break
    const next = main.getByRole('button', { name: /^Continue to/ }); if (await next.count()) { breaks++; await next.click(); await expect(next).toHaveCount(0); continue }
    const before = await main.locator('.prompt').first().innerText()
    if (n === 5) { // stop, close the page and come back
      await expect(main.getByText(/^5 of 80 answered|5/).first()).toBeVisible(); await page.waitForTimeout(200); await page.reload(); await expect(page.getByText('5 of 80 questions answered')).toBeVisible(); await page.getByRole('button', { name: 'Resume at question 6' }).click(); await expect(main.locator('.prompt').first()).toHaveText(before)
    }
    const skip = main.getByRole('button', { name: 'Skip for now' }); if ((n === 3 || n === 20) && skipped < 2 && (await skip.count()) && (n === 3 ? skipped === 0 : true)) { skipped++; await skip.click() } else if (n % 9 === 8) { await page.waitForTimeout(360); await main.getByRole('button', { name: "I don't know" }).click(); n++ } else { await reply(page, n); n++ }
    if (n < 80) await expect(main.locator('.small.num b')).toHaveText(String(n))
  }
  expect(n).toBe(80); expect(skipped).toBe(2); expect(breaks).toBeGreaterThanOrEqual(9)
  await main.getByRole('button', { name: 'See my results' }).click(); await page.getByRole('button', { name: 'See the full report' }).click(); await expect(page.getByRole('heading', { name: 'Your first seven days' })).toBeVisible(); await expect(page.locator('ol.list > li')).toHaveCount(7)
  await page.getByRole('link', { name: 'Go to today' }).click(); await expect(page.locator('.hero h1')).toBeVisible(); expect(bad).toEqual([]); await page.waitForTimeout(300)
  await page.context().storageState({ path: 'e2e/.state/placed.json', indexedDB: true })
})

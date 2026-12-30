import { expect, test, type Page } from '@playwright/test'
import { film, noOverflow, reply, watch } from './helpers.ts'

test.use({ storageState: 'e2e/.state/placed.json' })
const UNITS: Record<string, string[]> = { ana: ['l1-small-samples', 'l2-bias', 'l3-contact'], ath: ['l1-vocabulary', 'l2-adaptation', 'l3-measuring'], run: ['l1-primary', 'l2-pitcher-read', 'l3-risk'], hit: ['l1-gather', 'l2-landing-window', 'l3-contact-depth'], inf: ['l1-ready', 'l2-hop-choice', 'l3-exchange'], iq: ['l1-counts', 'l2-run-value', 'l3-positioning'], men: ['l1-attention', 'l2-reset', 'l3-decisions'], out: ['l1-first-read', 'l2-drop-step', 'l3-throw-choice'], pit: ['l1-phases', 'l2-foot-contact', 'l3-camera-limits'], rec: ['l1-sleep', 'l2-fuel', 'l3-workload'] }
async function lesson(page: Page, id: string, n: number) {
  await page.goto(`#/lesson/${id}`); await page.getByRole('button', { name: 'Start lesson' }).click(); const main = page.locator('main'); let questions = 0, retries = 0
  for (let guard = 0; guard < 40; guard++) {
    if (await main.getByRole('heading', { name: 'Keep one idea' }).count()) break
    await noOverflow(page); while (await main.locator('.commit').count()) { const again = await main.getByRole('heading', { name: 'Try it on a different example' }).count(); await reply(page, n + questions + retries); if (again) retries++; else questions++; await expect(main.locator('.fb').first()).toBeVisible(); await page.waitForTimeout(30); if (again) break }
    for (const x of ['Show the breakdown', 'Compare with a strong answer', 'What could mislead you here?']) { const b = main.getByRole('button', { name: x }); if (await b.count()) await b.click() }
    await main.getByRole('button', { name: /^(Continue|Wrap up)$/ }).click()
  }
  await main.getByRole('button', { name: 'Save and finish' }).click(); await expect(main.getByRole('heading', { name: 'Lesson finished' })).toBeVisible(); return { questions, retries }
}
for (const [u, ids] of Object.entries(UNITS)) test(`${u}: all three lessons can be finished`, async ({ page }, info) => {
  test.skip(info.project.name === 'phone' && !['hit', 'iq'].includes(u), 'two units are enough on the phone size'); const bad = watch(page); await film(page); let q = 0, r = 0
  for (const [i, l] of ids.entries()) { const x = await lesson(page, `${u}-u1-${l}`, i); q += x.questions; r += x.retries } expect(q).toBeGreaterThanOrEqual(6); expect(r).toBeGreaterThanOrEqual(1)
  const academy = { ana: 'analytics', ath: 'athletic', run: 'baserunning', hit: 'hitting', inf: 'infield', iq: 'iq', men: 'mental', out: 'outfield', pit: 'pitching', rec: 'recovery' }[u]!
  await page.goto(`#/learn/${academy}`); await expect(page.locator('.tag', { hasText: 'Finished' })).toHaveCount(3); await expect(page.getByRole('img', { name: '3 of 3 lessons finished' })).toBeVisible(); expect(bad).toEqual([])
})
test('a lesson keeps its place and answers after a reload', async ({ page }) => {
  await film(page); await page.goto('#/lesson/iq-u1-l1-counts'); await page.getByRole('button', { name: 'Start lesson' }).click(); const next = page.getByRole('button', { name: 'Continue', exact: true })
  for (let i = 0; i < 8 && !(await page.locator('main .commit').count()); i++) { await next.click(); await page.waitForTimeout(30) } await reply(page, 1); await expect(page.locator('main .fb').first()).toBeVisible(); const step = await page.locator('main .num').first().innerText(); await page.waitForTimeout(200); await page.reload(); await expect(page.locator('main .num').first()).toHaveText(step); await expect(page.locator('main .fb').first()).toBeVisible()
  await page.goto('#/learn/iq'); await expect(page.getByText('In progress')).toBeVisible()
})
test('a five-minute review counts for the day and gives feedback each time', async ({ page }) => {
  await film(page); await page.goto('#/'); await page.getByRole('button', { name: '5 min', exact: true }).click(); await page.locator('.hero .btn.pri').click(); await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (let i = 0; i < 3; i++) { await reply(page, i); await expect(page.locator('main .fb').first()).toBeVisible(); await page.getByRole('button', { name: i === 2 ? 'Finish' : 'Next question' }).click() } await expect(page.getByRole('heading', { name: 'Review finished' })).toBeVisible(); await expect(page.getByText('Your streak is 1 day')).toBeVisible()
  await page.goto('#/progress'); await expect(page.locator('.card-p')).toContainText('120')
})
test('a challenge explains answers at the end and never reveals them early', async ({ page }) => {
  await film(page); await page.goto('#/challenge/iq-u1-counts'); if (await page.getByRole('heading', { name: 'That page is not here' }).count()) { await page.goto('#/learn/iq'); await page.getByText('Mastery challenge', { exact: true }).click() } await expect(page.getByText('You have not finished every lesson')).toBeVisible(); await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (let i = 0; i < 5; i++) { await expect(page.getByText(`Question ${i + 1} of 5`)).toBeVisible(); await expect(page.locator('main .fb')).toHaveCount(0); await reply(page, 0) } await expect(page.getByRole('heading', { name: 'Your answers explained' })).toBeVisible(); await page.locator('main details').first().locator('summary').first().click(); await expect(page.locator('main .fb').first()).toBeVisible()
})
test('skipping reschedules without touching ratings, and bookmarks and search work', async ({ page }) => {
  await film(page); await page.goto('#/progress'); const before = await page.locator('.card-p .big').innerText(); await page.goto('#/lesson/pit-u1-l1-phases'); await page.getByRole('button', { name: 'Bookmark this lesson' }).click(); await page.getByRole('button', { name: 'Skip for now' }).click(); await page.goto('#/week'); await expect(page.locator('main')).toContainText('Skipped'); await page.goto('#/progress'); await expect(page.locator('.card-p .big')).toHaveText(before)
  await page.goto('#/saved'); await expect(page.locator('main .item')).toHaveCount(1); await page.goto('#/search'); await page.getByLabel('Lessons, film and sources').fill('sleep'); await expect(page.getByRole('status')).toContainText('result'); await page.getByLabel('Lessons, film and sources').fill('zzqq'); await expect(page.getByRole('status')).toContainText('Nothing matches')
})
test('a new plan appears after Saturday at 8, once', async ({ page }) => {
  await film(page); const sat = new Date(); sat.setUTCDate(sat.getUTCDate() + ((6 - sat.getUTCDay() + 7) % 7 || 7)); sat.setUTCHours(15, 0, 0, 0); await page.clock.setFixedTime(sat); await page.goto('#/week'); await expect(page.locator('main')).toContainText('Week of Saturday'); const text = await page.locator('main').innerText(); await expect(page.locator('ol.list > li')).toHaveCount(7); await expect(page.locator('main')).toContainText('What changed'); await page.waitForTimeout(200); await page.reload(); await expect(page.locator('ol.list > li')).toHaveCount(7); expect(await page.locator('main').innerText()).toBe(text)
})
test('missing film can be swapped and never blocks learning', async ({ page }) => {
  await film(page, 'fail'); await page.goto('#/lesson/hit-u1-l1-gather'); await page.getByRole('button', { name: 'Start lesson' }).click(); for (let i = 0; i < 6 && !(await page.getByText('This video will not play right now').count()); i++) { await page.getByRole('button', { name: 'Continue', exact: true }).click(); await page.waitForTimeout(400) } await expect(page.getByText('This video will not play right now')).toBeVisible(); await expect(page.getByText(/hitter waits/)).toBeVisible(); await page.getByRole('button', { name: 'Continue', exact: true }).click(); await expect(page.locator('main').getByText('Step 3 of')).toBeVisible()
})
test('a double tap answers one question, and film that fails in a challenge is swapped', async ({ page }) => {
  await film(page, 'fail'); await page.goto('#/learn/hitting'); await page.getByText('Mastery challenge', { exact: true }).click(); await page.getByRole('button', { name: 'Start', exact: true }).click(); let swaps = 0
  for (let i = 0; i < 5; i++) { await expect(page.getByText(`Question ${i + 1} of 5`)).toBeVisible(); await page.waitForTimeout(400); const b = page.getByRole('button', { name: 'Use a question without video' }); if (await b.count()) { swaps++; await expect(page.locator('main .film')).not.toContainText('hitter waits'); await b.click(); await expect(page.locator('main .film')).toHaveCount(0); await page.waitForTimeout(400) } await page.getByRole('button', { name: "I don't know" }).dblclick() }
  await expect(page.getByRole('heading', { name: 'Not yet' })).toBeVisible(); expect(swaps).toBeGreaterThan(0); expect(await page.locator('section:has(> h2:text-is("Your answers explained")) > details').count()).toBe(5)
})
test('a challenge picks up where it stopped after a reload', async ({ page }) => {
  await film(page); await page.goto('#/learn/analytics'); await page.getByText('Mastery challenge', { exact: true }).click(); await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (let i = 0; i < 2; i++) { await expect(page.getByText(`Question ${i + 1} of 5`)).toBeVisible(); await page.waitForTimeout(400); await page.getByRole('button', { name: "I don't know" }).click() }
  await expect(page.getByText('Question 3 of 5')).toBeVisible(); const text = await page.locator('main .prompt').innerText(); await page.reload(); await expect(page.getByText('Question 3 of 5')).toBeVisible(); expect(await page.locator('main .prompt').innerText()).toBe(text)
  for (let i = 2; i < 5; i++) { await expect(page.getByText(`Question ${i + 1} of 5`)).toBeVisible(); await page.waitForTimeout(400); await page.getByRole('button', { name: "I don't know" }).click() }
  await expect(page.getByRole('heading', { name: 'Not yet' })).toBeVisible(); await page.goto('#/learn/analytics'); await page.getByText('Mastery challenge', { exact: true }).click(); await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

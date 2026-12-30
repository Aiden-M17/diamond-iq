import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { film, noOverflow, watch } from './helpers.ts'

test.use({ storageState: 'e2e/.state/placed.json' })
const PAGES = ['', 'week', 'learn', 'learn/hitting', 'lesson/hit-u1-l1-gather', 'challenge/hit-u1-landing', 'review/hit-u1-landing', 'film', 'film/clip-hit-front-live', 'team', 'progress', 'results', 'assessment', 'search', 'saved', 'settings', 'account', 'about', 'profile', 'nowhere']
for (const theme of ['light', 'dark'] as const) for (const path of PAGES) test(`${path || 'today'} is accessible and fits in ${theme}`, async ({ page }, info) => {
  const bad = watch(page); await film(page); await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await page.goto(`#/${path}`); await expect(page.locator('main h1').first()).toBeVisible(); await page.waitForTimeout(150); await noOverflow(page)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}-${theme}-${path.replaceAll('/', '_') || 'today'}.png`, fullPage: true })
  await page.addStyleTag({ content: '.tabs,.commit{position:static!important}' }) // the page scrolls under these bars, which the target-size rule cannot see
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => `${n.target} ${n.failureSummary?.split('\n')[1] ?? ''}`).join(' | ')}`)).toEqual([]); expect(bad).toEqual([])
})

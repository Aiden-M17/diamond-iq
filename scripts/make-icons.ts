/** Draws the PNG app icons from the SVG. Run it after changing public/icon.svg: npx tsx scripts/make-icons.ts */
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
const svg = readFileSync('public/icon.svg', 'utf8'); const square = svg.replace(' rx="96"', ''); const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage()
for (const [name, size, art] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-maskable', 512, square], ['apple-touch-icon', 180, square]] as const) { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`); writeFileSync(`public/${name}.png`, await p.screenshot({ omitBackground: true })) }
await b.close()

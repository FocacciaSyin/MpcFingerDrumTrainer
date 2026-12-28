import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

// 沿用面板印刷圖，保留空白 LCD，避免把教學示例當成實機狀態。
const svg = readFileSync(new URL('../../docs/media/diagrams/mpc-sample-top.svg',import.meta.url),'utf8')
  .replace(/<g id="fader-thumb">[\s\S]*?<\/g>/, '')
  .replace(/(<g id="display"[^>]*>\s*<rect[^>]*\/>)[\s\S]*?<g id="meters">/, '$1</g><g id="meters">')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({viewport:{width:720,height:876},deviceScaleFactor:2})
  await page.setContent(`<body style="margin:0;background:#eeeae1"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`)
  await page.locator('img').evaluate(img=>img.decode())
  await page.screenshot({path:process.argv[2]})
} finally { await browser.close() }

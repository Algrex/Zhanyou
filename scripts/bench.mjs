import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('[data-act=start]').click()
  await page.waitForTimeout(1800)
  console.log(
    await page.evaluate(async () => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const details = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = details ? gl.getParameter(details.UNMASKED_RENDERER_WEBGL) : 'Unknown'
      const start = performance.now()
      let frames = 0
      while (performance.now() - start < 4000) {
        await new Promise(requestAnimationFrame)
        frames++
      }
      return { gpu, fps: (frames * 1000) / (performance.now() - start) }
    }),
  )
} finally {
  await browser.close()
}

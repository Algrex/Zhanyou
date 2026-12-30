import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
page.on('console', (s) => {
  if (['warning', 'error'].includes(s.type())) console.log(s.text().slice(0, 240))
})
const shot = async (name) => {
  await page.waitForTimeout(450)
  await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 85 })
}
const click = (a) =>
  page
    .locator('[data-act="' + a + '"]')
    .first()
    .click({ timeout: 3000 })
const press = (k) => page.keyboard.press(k)
// Test-only movement helper uses the game's swept collisions for deterministic waypoints.
// No debug entry point is shipped to players. Input, interactions and timers run in-browser.
await page.route('**/src/main.ts*', async (route) => {
  const response = await route.fetch()
  const body = await response.text()
  await route.fulfill({
    response,
    body:
      body +
      '\n' +
      `
    window.walk=(points,look)=>{
      for(const [wing,s,t] of points){
        const q=wing?world(wing,s,t):{x:s,z:t}
        move(p,q.x-p.x,q.z-p.z)
        if(Math.hypot(p.x-q.x,p.z-q.z)>.03)throw Error('Blocked '+JSON.stringify({p,q}))
      }
      const [wing,s,t,h]=look
      const q=wing?world(wing,s,t):{x:s,z:t}
      yaw=Math.atan2(p.x-q.x,p.z-q.z)
      pitch=Math.atan2(h-1.63,2.1*Math.hypot(p.x-q.x,p.z-q.z))
      render(0)
      return focus?.label
    }
  `,
  })
})
const walk = (points, look) => page.evaluate(([a, b]) => window.walk(a, b), [points, look])
try {
  await page.addInitScript(() => {
    // Reproduce a returning player's collection in this isolated browser context.
    if (!localStorage.getItem('zhanyou.storage.v1'))
      localStorage.setItem('zhanyou.storage.v1', JSON.stringify({ stock: ['si'], cash: 0 }))
    window.tracks = []
    const NativeAudio = window.Audio
    window.Audio = class extends NativeAudio {
      constructor(url) {
        super(url)
        const record = { track: this, events: [] }
        window.tracks.push(record)
        this.addEventListener('playing', () => record.events.push(performance.now()))
      }
    }
  })
  await page.goto('http://127.0.0.1:5173/')
  assert.match(await page.locator('.meta').innerText(), /20:00/)
  await shot('menu')
  await click('catalog')
  await shot('catalog')
  assert.equal(await page.getByText('undefined', { exact: false }).count(), 0)
  await click('close')
  await click('map')
  await shot('map')
  await click('close')
  await click('start')
  await shot('start')
  console.log(await page.locator('#hud').innerText())
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  await page.waitForFunction(() => document.querySelector('#zone').textContent.includes('中央大厅'), null, {
    timeout: 15000,
  })
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await shot('lobby')
  const center = [0, 0, 0],
    ding = [1, 0.6, 0],
    lift = [1, 3.5, 0],
    front = [1, 8.45, 0]
  await walk([[0, -1.1, 0], center, ding, lift], [1, 15, 0, 1.5])
  await shot('hall')
  assert.match(await walk([front, [1, 8.45, 0.92]], [1, 8.45, 1.85, 1.43]), /101/)
  await shot('door')
  await press('e')
  assert.match(await walk([], [1, 8.45, 1.85, 1.43]), /101/)
  await press('f')
  await walk([[1, 8.45, 2.65]], [1, 10, 5.2, 1.25])
  await shot('lab')
  assert.match(await walk([[1, 8.45, 4.17]], [1, 7.54, 3.97, 1.42]), /服务器/)
  await press('f')
  await page.locator('.scanning').waitFor()
  await press('Tab')
  assert.match(await walk([[1, 8.45, 5.47]], [1, 8.45, 6.2, 0.8]), /实验箱/)
  await press('f')
  assert.ok(await page.locator('.scanning').count())
  await page.waitForTimeout(220)
  await page.screenshot({ path: 'test-results/scan.jpg' })
  await page.locator('[data-act="take:0"]').waitFor({ timeout: 4000 })
  await shot('loot')
  assert.ok(await page.locator('.modal').evaluate((e) => e.scrollHeight <= e.clientHeight))
  await click('take:0')
  await press('Tab')
  assert.match(await walk([front, lift, [1, 3.5, -1.4]], [1, 3.5, -2.55, 1.5]), /电梯/)
  await press('f')
  assert.equal((await page.locator('.floor').allTextContents()).join(''), '5F4F3F2F1F')
  await shot('elevator')
  await click('floor:5')
  await walk([lift, [1, 2.35, 1.55]], [1, 2.35, 2.55, 1.5])
  await shot('office')
  await press('f')
  await walk(
    [
      [1, 2.35, 0],
      [1, 2.35, 2.96],
    ],
    [1, 4, 5, 1.12],
  )
  await shot('principal')
  await walk(
    [
      [1, 2.35, 5.55],
      [1, 3.5, 5.55],
    ],
    [1, 3.5, 7.1, 1.78],
  )
  await shot('inscription')
  await walk(
    [
      [1, 2.35, 5.55],
      [1, 2.35, 3.81],
    ],
    [1, 4, 4.7, 1],
  )
  assert.match(await walk([[1, 3.56, 3.81]], [1, 3.58, 4.66, 0.91]), /拾取/)
  await press('f')
  await walk([[1, 2.35, 3.81]], [1, 3, 4, 0.8])
  assert.match(
    await walk(
      [
        [1, 2.35, 6.49],
        [1, 6.15, 6.49],
      ],
      [1, 6.53, 6.68, 0.43],
    ),
    /旧开关/,
  )
  await press('f')
  await shot('puzzle')
  assert.doesNotMatch(await page.locator('.modal').innerText(), /相邻|熄灭/)
  const lit = await page
    .locator('.circuit button')
    .evaluateAll((nodes) => nodes.map((n) => n.classList.contains('lit')))
  const solution = Array.from({ length: 512 }, (_, i) => i).find((bits) =>
    lit.every((v, i) => {
      let on = v
      for (let j = 0; j < 9; j++)
        if (
          bits & (1 << j) &&
          Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1
        )
          on = !on
      return !on
    }),
  )
  assert.ok(solution)
  for (let i = 0; i < 9; i++) if (solution & (1 << i)) await click('switch:' + i)
  const arrived = async (floor) =>
    page.waitForFunction((f) => document.querySelector('#zone').innerText.includes(f), floor, {
      timeout: 8000,
    })
  await page.waitForTimeout(2150)
  await shot('descending')
  await arrived('封存室')
  const audio = await page.evaluate(() =>
    window.tracks.map(({ track, events }) => ({
      url: track.src,
      t: track.currentTime,
      loop: track.loop,
      at: events[0],
      volume: track.volume,
    })),
  )
  console.log(audio)
  const [music, voice] = audio
  assert.ok(music.loop && !voice.loop && music.t > voice.t && voice.t > 0)
  assert.ok(voice.at - music.at >= 1000 && voice.at - music.at <= 3000)
  await shot('landed')
  assert.equal(
    await walk(
      [
        [1, 5.69, 5.42],
        [1, 4.63, 5.42],
      ],
      [1, 4.63, 6.31, 0.77],
    ),
    undefined,
  )
  assert.match(
    await walk(
      [
        [1, 5.69, 5.42],
        [1, 4.21, 5.42],
      ],
      [1, 4.21, 4.43, 1.2],
    ),
    /拾取/,
  )
  await press('f')
  await walk(
    [
      [1, 3.5, 5.42],
      [1, 3.5, 3.65],
      [1, 2.24, 3.65],
    ],
    [1, 1.875, 3.16, 1.32],
  )
  await press('f')
  await page.locator('.inventory strong').filter({ hasText: '保管柜' }).waitFor({ timeout: 2200 })
  await press('Tab')
  await walk(
    [
      [1, 3.5, 3.65],
      [1, 3.5, 5.42],
    ],
    [1, 3.5, 3, 1.65],
  )
  await shot('treasury')
  assert.match(await walk([[1, 3.5, 5.45]], [1, 3.5, 6.39, 1]), /密码柜/)
  await shot('vault')
  await press('f')
  await page.locator('[aria-label="司母戊鼎"]').waitFor({ timeout: 5000 })
  await click('take:0')
  await shot('bronze')
  await press('Tab')
  assert.match(
    await walk(
      [
        [1, 5.69, 5.45],
        [1, 5.69, 6.51],
      ],
      [1, 6.15, 6.87, 1.03],
    ),
    /返回/,
  )
  await press('f')
  await page.waitForTimeout(2400)
  await shot('ascending')
  await arrived('校长室')
  await press('f')
  await arrived('封存室')
  await press('f')
  await arrived('校长室')
  await page.waitForFunction(() => window.tracks[1].track.ended, null, { timeout: 14000 })
  assert.ok(
    await page.evaluate(
      () =>
        window.tracks.length === 2 &&
        window.tracks[0].track.currentTime > 22 &&
        window.tracks[0].track.volume > 0.3 &&
        window.tracks[1].events.length === 1,
    ),
  )
  await walk([[1, 2.35, 6.52], [1, 2.35, 0], lift, [1, 3.5, -1.42]], [1, 3.5, -2.55, 1.5])
  await press('f')
  await click('floor:2')
  const shan = [-1, 0.6, 0],
    westLift = [-1, 3.5, 0]
  assert.match(
    await walk(
      [lift, ding, center, shan, westLift, [-1, 10.05, 0], [-1, 10.05, 0.9]],
      [-1, 10.05, 1.85, 1.43],
    ),
    /219/,
  )
  await press('f')
  await walk([[-1, 10.05, 3.15]], [-1, 11, 5.2, 1.1])
  await shot('advisor')
  assert.match(await walk([[-1, 10.05, 5.63]], [-1, 10.04, 6.39, 0.96]), /文件柜/)
  await press('f')
  await page.locator('.scanning').waitFor()
  await press('Tab')
  assert.match(
    await walk(
      [
        [-1, 10.05, 2.68],
        [-1, 12.68, 2.68],
      ],
      [-1, 12.68, 3.43, 1.09],
    ),
    /背包/,
  )
  await press('f')
  await page.locator('.scanning').waitFor()
  await press('Tab')
  await walk([[-1, 10.05, 2.68]], [-1, 10, 4.5, 0.8])
  await walk([[-1, 10.05, 0], westLift, [-1, 3.5, -1.42]], [-1, 3.5, -2.55, 1.5])
  await press('f')
  assert.equal((await page.locator('.floor').allTextContents()).join(''), '5F4F3F2F1F')
  await click('floor:5')
  await walk([westLift, [-1, 2.35, 1.55]], [-1, 2.35, 2.55, 1.5])
  await press('f')
  await walk(
    [
      [-1, 2.35, 0],
      [-1, 2.35, 2.96],
    ],
    [-1, 4, 5, 1.12],
  )
  await shot('lounge')
  assert.match(
    await walk(
      [
        [-1, 2.35, 5.22],
        [-1, 5.72, 5.22],
      ],
      [-1, 6.57, 5.15, 1.24],
    ),
    /拾取/,
  )
  await press('f')
  await walk([[-1, 2.35, 5.22]], [-1, 2.35, 6.4, 0.8])
  assert.match(await walk([[-1, 2.35, 5.4]], [-1, 2.35, 6.2, 0.8]), /物资箱/)
  await press('f')
  await page.locator('.inventory strong').filter({ hasText: '物资箱' }).waitFor({ timeout: 4500 })
  await press('Tab')
  await walk([[-1, 2.35, 0], westLift, [-1, 3.5, -1.42]], [-1, 3.5, -2.55, 1.5])
  await press('f')
  await click('floor:3')
  await walk([westLift, shan, center, [0, 0, 4]], [0, 0, 25, -5])
  await shot('deck')
  assert.match(
    await walk(
      [
        [0, -4.1, 4],
        [0, -4.1, 4.75],
      ],
      [0, -4.1, 5.85, 1.51],
    ),
    /拾取/,
  )
  await press('f')
  await press('Tab')
  await shot('both')
  await page.locator('[aria-label="后母戊鼎"]').waitFor({ timeout: 2400 })
  await press('Tab')
  await walk([[0, -4.1, 4]], [0, 0, 8, 1])
  await walk(
    [
      [0, 3.65, 4],
      [0, 3.65, 24],
      [0, 0, 24],
      [0, -9, 23],
    ],
    [0, -9, 26, 2],
  )
  await page.getByText('撤离成功').waitFor({ timeout: 6500 })
  await shot('success')
  assert.ok(await page.evaluate(() => window.tracks.every(({ track }) => track.paused)))
  await page.reload()
  await click('stock')
  assert.equal(await page.locator('[data-act="sale:si"] em').innerText(), '×2')
  assert.ok((await page.locator('.item').count()) >= 3)
  await click('sellAll')
  await click('sell')
  assert.match(await page.locator('.blank').innerText(), /空/)
  await page.reload()
  assert.notEqual(await page.locator('.tools .price').innerText(), '0')
  await click('start')
  await press('Tab')
  await page.locator('.inventory').waitFor({ timeout: 2500 })
  assert.equal(await page.locator('.packGrid .empty').count(), 40)
  await press('Tab')
  await press('Escape')
  await click('giveup')
  await click('fail')
  await page.getByText('行动失败').waitFor({ timeout: 2500 })
  assert.equal(errors.length, 0)
  console.log('Browser route passed')
} finally {
  await browser.close()
}

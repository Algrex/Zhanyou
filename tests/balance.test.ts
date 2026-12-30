import { test, expect } from 'vitest'
import { Raid, used, rules } from '../src/game'
import { rooms, boxes, drops, secretId } from '../src/layout'
import { byId } from '../src/items'

// Count all available loot before the bag limit. Each public room of a type
// gets the same chance of being visited, including rooms with bonus safes.
function sample(collected: boolean) {
  let seed = 20428
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const types = ['辅导员办公室', '实验机房', '老师办公室']
  const choices = types.map((name) => rooms.filter((r) => r.active && r.name === name))
  const totals = [0, 0, 0, 0]
  const slots: number[] = []
  let reds = 0
  const runs = 5000
  for (let i = 0; i < runs; i++) {
    const selected = choices.map((list) => list[Math.floor(random() * list.length)].id)
    const route = [...selected, '5A', secretId]
    const containers = boxes.filter((b) => route.includes(b.room.id))
    const raid = new Raid({ stock: collected ? ['si'] : [], cash: 0 }, containers, random)
    if (raid.boxes.get(secretId)?.[0] !== 'si') throw Error('本局密码柜缺少司母戊鼎')
    const groups: string[][] = [[], [], [], []]
    for (const b of containers) groups[Math.min(3, route.indexOf(b.room.id))].push(...raid.boxes.get(b.id)!)
    for (const d of drops) {
      if (!d.room) continue
      const n = route.indexOf(d.room.id),
        item = raid.loose.get(d.id)
      if (n >= 0 && item) groups[Math.min(3, n)].push(item)
    }
    groups.forEach((group, n) => (totals[n] += used(group)))
    const loot = groups.flat()
    reds += loot.filter((item) => item !== 'si' && byId.get(item)!.rank === 4).length
    slots.push(used(loot))
  }
  slots.sort((a, b) => a - b)
  const mean = totals.reduce((a, b) => a + b, 0) / runs
  console.log({
    collected,
    runs,
    means: totals.map((n) => n / runs),
    mean,
    otherReds: reds / runs,
    p10: slots[500],
    median: slots[2500],
    p90: slots[4500],
    full: slots.filter((n) => n >= rules.capacity).length / runs,
  })
  return { mean, reds: reds / runs, median: slots[runs / 2] }
}
test.each([false, true])('四房路线，仓库已收藏鼎 %s', (collected) => {
  const result = sample(collected)
  expect(result.mean).toBeGreaterThanOrEqual(rules.capacity)
  expect(result.mean).toBeLessThanOrEqual(rules.capacity + 6)
  expect(result.median).toBeGreaterThanOrEqual(rules.capacity)
  expect(result.reds).toBeGreaterThan(0)
})

test('全楼按地图开放房间统计随机红装，暗室归入校长室，不含每局必刷鼎', () => {
  const runs = 10000
  const roomCount = rooms.filter((r) => r.active && r.id !== secretId).length
  expect(roomCount).toBe(24)
  let seed = 3657
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let reds = 0,
    gold = 0,
    purple = 0,
    relics = 0
  function count(id: string) {
    if (id === 'si') {
      relics++
      return
    }
    const rank = byId.get(id)!.rank
    if (rank === 4) reds++
    if (rank === 3) gold++
    if (rank === 2) purple++
  }
  for (let i = 0; i < runs; i++) {
    const raid = new Raid({ cash: 0, stock: i % 2 === 0 ? ['si'] : [] }, boxes, random)
    for (const list of raid.boxes.values()) list.forEach(count)
    raid.loose.forEach(count)
  }
  const average = reds / (runs * roomCount)
  console.log({
    runs,
    roomCount,
    redsPerRoom: average,
    perRaid: { reds: reds / runs, gold: gold / runs, purple: purple / runs, relics: relics / runs },
  })
  expect(relics).toBe(runs)
  expect(Math.abs(average - 0.65)).toBeLessThan(0.015)
})

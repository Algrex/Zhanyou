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
  expect(result.reds).toBeLessThan(0.65)
})

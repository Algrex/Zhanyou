import { test, expect } from 'vitest'
import { boxes, scenery } from '../src/layout'
import { flip, scramble, Raid, readSave, rules, sell, worth } from '../src/game'
import { items, weights, roll } from '../src/items'
const create = () => new Raid(readSave(null), [{ id: '101', pool: 1 }], () => 0.5)

test('物品 ID 唯一，品质概率和为 100，每个来源均可正常出货', () => {
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
  for (const [pool, w] of weights.entries()) {
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(100)
    for (const r of [0, 0.5, 0.99999]) expect(items.some((i) => i.id === roll(pool, () => r))).toBe(true)
  }
})
test('逐格揭晓、暂停保留、取走后空格不改变后续顺序', () => {
  const r = create(),
    list = ['book', 'usb', 'pi', 'hou', 'si']
  r.boxes.set('101', list)
  for (const [i, d] of [0.5, 0.69, 0.88, 1.06, 1.25].entries()) {
    r.advance('101', d - 0.01)
    r.tick(30, false)
    expect(r.take('101', i)).toBe(false)
    expect(r.advance('101', 0.01)).toBe(list[i])
    expect(r.take('101', i)).toBe(true)
    expect(r.take('101', i)).toBe(false)
  }
  expect(r.space).toBe(16)
})
test('格数不足不会消费露天物品或柜内物品', () => {
  const r = create()
  r.bag = Array(rules.capacity - 3).fill('card')
  expect(r.pick('terrace')).toBe(false)
  r.bag.pop()
  expect(r.pick('terrace')).toBe(true)
  expect(r.pick('terrace')).toBe(false)
  r.advance('101', 9)
  expect(r.take('101', 0)).toBe(false)
  expect(r.boxes.get('101')![0]).toBeTruthy()
})
test('计时开关及限定掉落', () => {
  const r = new Raid(readSave(null), boxes, () => 0.04, false)
  r.tick(1201, false)
  expect(r.status).toBe('playing')
  const timed = new Raid(readSave(null), [], () => 0.5, true)
  expect(timed.time).toBe(1200)
  timed.tick(1199, false)
  expect(timed.status).toBe('playing')
  timed.tick(1, false)
  expect(timed.status).toBe('failed')
  expect([...r.boxes.values()].flat().filter((id) => id === 'si')).toHaveLength(1)
  expect(r.boxes.get('4A')).toContain('si')
  expect(r.boxes.get('519')).toContain('approved5')
  expect(r.loose.get('124-radar')).toBe('radar')
  const stored = new Raid({ stock: ['si'], cash: 0 }, boxes, () => 0.4)
  expect(stored.boxes.get('4A')).toEqual(['si'])
  expect(stored.boxes.get('219')).toContain('leave2')
})
test('九灯开关初始未完成且总有解', () => {
  const states = new Set([0])
  for (let i = 0; i < 9; i++) for (const b of [...states]) states.add(flip(b, i))
  for (let i = 0; i < 64; i++) {
    const board = scramble()
    expect(board).not.toBe(0)
    expect(states.has(board)).toBe(true)
  }
})
test('撤离需要连续三秒，只能结算一次，局外存档可读写与出售', () => {
  const r = create()
  r.bag = ['card', 'card', 'pen']
  r.tick(2, true)
  r.tick(1, false)
  r.tick(2.9, true)
  expect(r.status).toBe('playing')
  r.tick(0.11, true)
  r.tick(4, true)
  r.finish(true)
  const s = readSave(JSON.stringify(r.save))
  expect(s.stock).toEqual(r.bag)
  expect(sell(s, 'card')).toBe(120)
  expect(s.stock).toEqual(['card', 'pen'])
  sell(s)
  expect(s.cash).toBe(worth(r.bag))
  expect(sell(s)).toBe(0)
})
test('超时与主动退出只清空本局，撤离同帧超时优先失败', () => {
  for (const timeout of [true, false]) {
    const r = create()
    r.save.stock.push('book')
    r.bag.push('cube')
    if (timeout) {
      r.time = 3
      r.tick(3, true)
    } else r.finish(false)
    expect(r.status).toBe('failed')
    expect(r.save.stock).toEqual(['book'])
    expect(r.bag).toEqual([])
  }
  expect(readSave('bad JSON')).toEqual({ stock: [], cash: 0 })
})

test('40 格背包满格后不再收取新物品，暗室容器各自独立', () => {
  const r = new Raid(readSave(null), boxes, () => 0)
  const vault = boxes.filter((b) => b.room.id === '4A')
  expect(vault).toHaveLength(3)
  expect(scenery).toHaveLength(5)
  for (const prop of scenery) {
    expect(r.boxes.has(prop.id)).toBe(false)
    expect(r.scans.has(prop.id)).toBe(false)
  }
  expect(r.boxes.size).toBe(boxes.length)
  expect(vault.every((b) => b.pool === 2)).toBe(true)
  expect([...r.loose.keys()].filter((k) => k.startsWith('4A-'))).toHaveLength(2)
  r.bag = ['si', 'hou', ...Array(26).fill('card')]
  expect(r.pick('4A-cube')).toBe(true)
  expect(r.space).toBe(40)
  expect(r.pick('4A-gpu')).toBe(false)
  expect(r.loose.has('4A-gpu')).toBe(true)
})

test('连续带出司母戊鼎，每局仅可从暗室密码柜拾取一次', () => {
  const save = readSave(null)
  const cabinet = boxes.find((b) => b.room.id === '4A' && b.kind === 7)!
  for (let i = 0; i < 6; i++) {
    const r = new Raid(save, boxes)
    expect([...r.boxes.values()].flat().filter((id) => id === 'si')).toHaveLength(1)
    expect(r.boxes.get(cabinet.id)).toEqual(['si'])
    expect([...r.loose.values()]).not.toContain('si')
    expect(scenery.every((b) => !r.boxes.has(b.id))).toBe(true)
    r.advance(cabinet.id, 1.25)
    r.bag = Array(32).fill('book')
    expect(r.take(cabinet.id, 0)).toBe(false)
    r.bag.pop()
    expect(r.take(cabinet.id, 0)).toBe(true)
    expect(r.take(cabinet.id, 0)).toBe(false)
    expect(r.space).toBe(40)
    r.tick(3, true)
    expect(save.stock.filter((id) => id === 'si')).toHaveLength(i + 1)
  }
})

import { test, expect } from 'vitest'
import {
  rooms,
  scale,
  secretId,
  boxes,
  world,
  move,
  spawn,
  stairs,
  local,
  roomAt,
  exit,
  atExit,
  type Player,
  type Point,
} from '../src/layout'
function walk(p: Player, q: Point) {
  move(p, q.x - p.x, q.z - p.z)
  expect(p.x).toBeCloseTo(q.x)
  expect(p.z).toBeCloseTo(q.z)
}
test('出生点、入口、外梯、三层平台和撤离区可双向通行', () => {
  const p = spawn()
  walk(p, { x: -1.1, z: 0 })
  walk(p, { x: -1.1, z: 24 })
  walk(p, exit)
  expect(atExit(p)).toBe(true)
  walk(p, { x: stairs.x, z: 24 })
  walk(p, { x: stairs.x, z: 3 })
  expect(p.floor).toBe(3)
  walk(p, { x: stairs.x, z: 24 })
  expect(p.floor).toBe(1)
})
test.each([1, 2, 3, 4, 5])('%i 楼跨翼规则及山翼顺序', (floor) => {
  const p = { floor, stairs: false, ...world(-1, 3.5, 0) }
  walk(p, world(-1, 0.6, 0))
  if (floor < 4) {
    walk(p, { x: 0, z: 0 })
    walk(p, world(1, 0.6, 0))
    walk(p, world(1, 3.5, 0))
  } else {
    move(p, -20, 0)
    expect(p.x).toBeGreaterThan(0)
  }
  const side = rooms.filter((r) => r.floor === floor && r.wing === -1 && r.id.length === 3)
  expect(side.map((r) => r.side)).toEqual([1, 1, 1, -1, -1, -1])
  expect(side[0].s).toBe(side.at(-1)!.s)
  expect(side[0].s).toBeLessThan(side[1].s)
})
test.each(rooms.filter((r) => r.active && r.id !== secretId))(
  '$id 从电梯前沿走廊进房，关门阻挡，检查房间面积',
  (r) => {
    const p = { ...world(r.wing, 3.5, 0), floor: r.floor, stairs: false }
    const door = world(r.wing, r.door, 0)
    walk(p, door)
    const dest = world(r.wing, r.door, 5.54 * r.side)
    move(p, dest.x - p.x, dest.z - p.z)
    expect(Math.abs(local(r.wing, p).t)).toBeLessThan(r.wall)
    r.open = true
    try {
      walk(p, door)
      walk(p, dest)
      expect(roomAt(p)).toBe(r)
      expect(scale * scale).toBeGreaterThanOrEqual(4)
      walk(p, door)
    } finally {
      r.open = false
    }
  },
)

test('隐藏室不能从四楼走廊进入', () => {
  const p = { ...world(1, 2.35, 0), floor: 4, stairs: false }
  const q = world(1, 2.35, 4)
  move(p, q.x - p.x, q.z - p.z)
  expect(roomAt(p)).toBeUndefined()
  expect(boxes.filter((b) => b.kind === 7)).toHaveLength(1)
})

export type Wing = 1 | -1
export type Point = { x: number; z: number }
export type Player = Point & { floor: number; stairs: boolean }
// Plan coordinates keep the reference silhouette. Each horizontal unit now spans 2.1 metres.
export const scale = 2.1
export const height = 3.8,
  depth = 7.4,
  hall = 1.85,
  radius = 0.32 / scale
export const stairs = { x: 3.65, half: 1.48, top: 7.4, bottom: 21.4 }
export const exit = { x: -9, z: 23, r: 2.6 }
export const wings: Wing[] = [1, -1]
// Positive wing ID denotes 鼎. From the courtyard it is on the left.
export const sideOf = (x: number): Wing => (x < 0 ? 1 : -1)
export const wingName = (w: Wing) => (w === 1 ? '实验区' : '办公区')
export const angle = (w: Wing) => (w === 1 ? 0.39 : 0.56)
export const width = (w: Wing) => (w === 1 ? 5.2 : 8.4)
export const length = (w: Wing) => 7 + (w === 1 ? 9 : 3) * width(w)
export function world(w: Wing, s: number, t: number): Point {
  const c = Math.cos(angle(w)),
    a = Math.sin(angle(w))
  return { x: -w * (8 + c * s - a * t), z: a * s + c * t }
}
export function local(w: Wing, p: Point) {
  const c = Math.cos(angle(w)),
    a = Math.sin(angle(w)),
    d = -w * p.x - 8
  return { s: c * d + a * p.z, t: -a * d + c * p.z }
}
export type Room = {
  id: string
  floor: number
  wing: Wing
  s: number
  side: number
  size: number
  door: number
  wall: number
  name: string
  active: boolean
  open: boolean
}
export type Box = {
  id: string
  floor: number
  wing: Wing
  s: number
  t: number
  pool: number
  room: Room
  kind: number
  y: number
}
export type Prop = { room: Room; s: number; t: number; kind: string; w: number; d: number }
export type Drop = {
  id: string
  floor: number
  room?: Room
  point: Point
  y: number
  item: string
  chance: number
}
export const props: Prop[] = [],
  drops: Drop[] = [{ id: 'terrace', floor: 3, point: { x: -4.1, z: 5.85 }, y: 0.77, item: 'hou', chance: 1 }]
export const corner = { s: 6.53, t: 6.82 },
  hatch = { s: 5.69, t: 6.51, half: 0.57 }
export const secretId = '4A'
export const rooms: Room[] = [],
  boxes: Box[] = [],
  scenery: Box[] = []
const labs = [[1, 2, 4, 6, 8], [1, 4], [1, 2, 3, 5, 7], [], []]
function addRoom(room: Room) {
  rooms.push(room)
  if (!room.active) return
  const { wing, floor, side, s, name, id, size } = room
  const lab = name === '实验机房',
    principal = id === '5A',
    secret = id === secretId
  function prop(kind: string, x: number, z: number, w: number, d: number) {
    props.push({ room, s: s + x, t: z * side, w, d, kind })
  }
  function container(kind: number, x: number, z: number, y = 0, suffix = '') {
    const pool = [0, 1, 2, 1, 1, 0, 0, 2, 2][kind]
    const interactive = !secret || kind === 7 || kind === 8
    const collection = interactive ? boxes : scenery
    collection.push({
      id: (!secret && [0, 1].includes(kind)) || kind === 7 ? id : id + '-' + kind + suffix,
      floor,
      wing,
      s: s + x,
      t: z * side,
      pool: secret ? 2 : pool,
      room,
      kind,
      y,
    })
    if (!y)
      prop(
        'container',
        x,
        z,
        kind === 8 ? 1.48 : kind === 4 ? 1 : 0.64,
        kind === 8 ? 0.26 : kind === 3 ? 0.56 : 0.48,
      )
  }
  function loose(item: string, x: number, z: number, y: number, chance = 1) {
    drops.push({ id: id + '-' + item, room, floor, point: world(wing, s + x, z * side), item, y, chance })
  }
  if (secret) {
    container(7, 0, 6.63)
    container(8, -1.625, 2.94, 0, 'left')
    container(8, 1.615, 2.94, 0, 'right')
    prop('container', 0, 2.82, 1.8, 0.35)
    container(2, -1.23, 6.55)
    container(2, 1.13, 6.55, 0, 'east')
    container(5, -2.48, 6.55)
    container(3, 2.74, 3.55)
    container(1, -2.74, 3.55)
    for (const [i, item] of [null, 'cube', 'gpu', null].entries()) {
      const x = -2.05 + i * 1.38
      prop(item ? 'plinth' : 'ornament', x, 4.43, 0.63, 0.63)
      if (item) loose(item, x, 4.43, 1.03)
    }
    return
  }
  const edge = size / 2 - 0.43
  if (!principal) prop('shelf', edge, 5.14, 0.46, 1.9)
  if (principal) {
    prop('oldDesk', 0.34, 4.7, 1.26, 0.72)
    loose('book', 0.08, 4.66, 0.82)
    prop('plant', corner.s - s, corner.t, 0.32, 0.32)
    return
  }
  if (id === '5B') {
    prop('sofa', 0.86, 3.35, 1.9, 0.61)
    prop('tea', 0.86, 4.26, 1.33, 0.55)
    loose('coffee', 0.78, 4.28, 0.6)
    container(5, -1.2, 6.6)
  } else {
    prop(lab ? 'bench' : 'desk', 0.74, 3.52, 2.24, 0.84)
    loose(
      lab ? 'pi' : name === '老师办公室' ? 'radar' : 'book',
      0.15,
      3.38,
      0.82,
      lab ? 0.66 : name === '老师办公室' ? 0.12 : 1,
    )
    container(6, 1.48, 3.43, 0.82)
    if (lab) {
      prop('bench', 0.74, 5.08, 2.24, 0.84)
      container(1, -1.18, 6.61)
      container(3, -2.06, 4.21)
      container(4, 1.1, 6.56)
    } else {
      container(0, -1.16, 6.63)
      loose('top', -1.16, 6.58, 1.59, 0.57)
      prop('desk', -2.76, 4.8, 1.65, 0.8)
      loose('desk', -2.96, 4.69, 0.82)
      container(5, 1.77, 6.64)
    }
  }
  loose('shelf', edge, 5.15, 1.15)
  if (lab) loose('top', -1.18, 6.58, 0.89, 0.49)
  if (['101', '106', '303', '307', '224', '419', '524'].includes(id)) container(2, 0.02, 6.62)
}
for (let floor = 1; floor <= 5; floor++) {
  for (let n = 1; n <= 24; n++) {
    const wing = n <= 18 ? 1 : -1,
      size = width(wing)
    // From above the mountain wing runs right, out on its front edge and back on the rear.
    const bay = wing === 1 ? (n <= 9 ? n - 1 : 18 - n) : n <= 21 ? n - 19 : 24 - n
    const side = wing === 1 ? (n <= 9 ? 1 : -1) : n <= 21 ? 1 : -1
    const s = 7 + size * (bay + 0.5)
    const active = wing === 1 ? labs[floor - 1].includes(n) : [19, 24].includes(n)
    const name = n === 19 ? '辅导员办公室' : n === 24 ? '老师办公室' : active ? '实验机房' : '教研室'
    addRoom({
      id: String(floor * 100 + n),
      floor,
      wing,
      s,
      side,
      size,
      door: s - 1.15,
      wall: hall,
      name,
      active,
      open: false,
    })
  }
}
for (const wing of wings)
  addRoom({
    id: wing === 1 ? '5A' : '5B',
    floor: 5,
    wing,
    s: 3.5,
    side: 1,
    size: 7,
    door: 2.35,
    wall: 2.55,
    name: wing === 1 ? '校长室' : '会客厅',
    active: true,
    open: false,
  })
addRoom({
  id: secretId,
  floor: 4,
  wing: 1,
  s: 3.5,
  side: 1,
  size: 7,
  door: 2.35,
  wall: 2.55,
  name: '封存室',
  active: true,
  open: false,
})
export const floorRooms = Array.from({ length: 6 }, (_, f) => rooms.filter((r) => r.floor === f))
export const floorBoxes = Array.from({ length: 6 }, (_, f) => boxes.filter((r) => r.floor === f))
export const spawn = (): Player => ({ x: -1.1, z: 30.3, floor: 1, stairs: false })
export const elevation = (p: Player) =>
  p.stairs ? ((stairs.bottom - p.z) * height * 2) / (stairs.bottom - stairs.top) : height * (p.floor - 1)
export function atExit(p: Player) {
  return !p.stairs && p.floor === 1 && Math.hypot(p.x - exit.x, p.z - exit.z) <= exit.r
}
export function roomAt(p: Player) {
  const w = sideOf(p.x),
    { s, t } = local(w, p)
  return floorRooms[p.floor].find(
    (r) =>
      r.wing === w &&
      r.active &&
      Math.abs(s - r.s) < r.size / 2 &&
      t * r.side > r.wall &&
      t * r.side <= depth,
  )
}
export function location(p: Player) {
  if (p.stairs) return '露天楼梯'
  if (p.z > 7.4 && p.floor === 1 && !roomAt(p) && local(sideOf(p.x), p).t > 7.4) return '中央庭院'
  if (Math.abs(p.x) < 8 && p.floor <= 3) return ['', '中央大厅', '室内连廊', '露天平台'][p.floor]
  const r = roomAt(p)
  return r
    ? r.id + ' · ' + r.name
    : wingName(sideOf(p.x)) + ' · ' + (local(sideOf(p.x), p).s < 7 ? '电梯厅' : '走廊')
}
export function inDoor(r: Room, p: Player) {
  const { s, t } = local(r.wing, p)
  return r.floor === p.floor && Math.abs(s - r.door) < 0.7 && Math.abs(t - r.side * r.wall) < 0.5
}
const onStair = (x: number) => Math.abs(x - stairs.x) < stairs.half - 0.09
const fixtures = new Map(rooms.map((r) => [r, props.filter((q) => q.room === r)]))
function free(x: number, z: number, f: number) {
  const ax = Math.abs(x),
    w = sideOf(x),
    { s, t } = local(w, { x, z })
  if (f === 1 && z >= 7.4 && z < 36 && ax < 22 && t > 7.48) {
    if (ax > 11.3 && ax < 15.7 && z > 20.2 && z < 29.8) return false
    if (Math.abs(Math.abs(x - exit.x) - 2) < 0.11 && Math.abs(z - exit.z + 2.1) < 0.12) return false
    if (Math.abs(x - stairs.x) < stairs.half + 0.08 && z < stairs.bottom) return false
    return true
  }
  if (f === 3 && Math.abs(x + 4.1) < 0.56 && Math.abs(z - 5.85) < 0.49) return false
  if (f <= 3 && ax <= 8.25 + Math.tan(angle(w)) * -z && Math.abs(z) < 1.79) return true
  if (f <= 3 && ax < 6.45 && z >= 0 && z <= 7.5) {
    if (f === 3) return z < 7.31 || onStair(x)
    if (z < 7.25) return true
    return f === 1 && ax < 1.95
  }
  if (s < 0.09 || s > length(w) - 0.12) return false
  if (s < 7 && Math.abs(t) < 2.45) return true
  if (Math.abs(t) < hall - 0.09) return true
  if (Math.abs(t) > depth - 0.12) return false
  for (const r of floorRooms[f]) {
    if (!r.active || r.wing !== w || Math.abs(s - r.s) > r.size / 2 - 0.1 || t * r.side < 0) continue
    const d = t * r.side
    if (d < r.wall + 0.13) return r.id !== secretId && r.open && Math.abs(s - r.door) < 0.46
    return !fixtures.get(r)!.some((q) => Math.abs(s - q.s) < q.w / 2 && Math.abs(t - q.t) < q.d / 2)
  }
  return false
}
// A swept player circle. Keep the stair ramp a separate surface to prevent switching floors from the side.
const ring = Array.from({ length: 12 }, (_, i) => [
  radius * Math.cos((i * Math.PI) / 6),
  radius * Math.sin((i * Math.PI) / 6),
])
function attempt(p: Player, x: number, z: number) {
  const ramp =
    (p.stairs ||
      (p.floor === 1 && p.z >= stairs.bottom - radius) ||
      (p.floor === 3 && p.z <= stairs.top + radius)) &&
    z > stairs.top &&
    z < stairs.bottom &&
    onStair(x)
  const floor = p.stairs && !ramp ? (z <= stairs.top ? 3 : 1) : p.floor
  if (p.stairs && !ramp && z > stairs.top && z < stairs.bottom) return
  for (const [dx, dz] of ring) {
    const a = x + dx,
      b = z + dz
    if (
      (ramp || p.stairs || (floor === 1 && z >= stairs.bottom) || (floor === 3 && z <= stairs.top)) &&
      b >= stairs.top &&
      b <= stairs.bottom &&
      onStair(a)
    )
      continue
    if (ramp && b >= stairs.top && b <= stairs.bottom) return
    if (!free(a, b, ramp ? (b < stairs.top ? 3 : 1) : floor)) return
  }
  p.x = x
  p.z = z
  p.stairs = ramp
  p.floor = ramp ? (z < 14.4 ? 3 : 1) : floor
}
export function move(p: Player, dx: number, dz: number) {
  const n = Math.ceil(Math.hypot(dx, dz) / 0.12)
  for (let i = 0; i < n; i++) {
    attempt(p, p.x + dx / n, p.z)
    attempt(p, p.x, p.z + dz / n)
  }
}

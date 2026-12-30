import * as T from 'three'
import { office, treasury, oldTiles, marble, metalDesk, plinth } from './interiors'
import {
  angle,
  depth,
  exit,
  floorBoxes,
  scenery,
  floorRooms,
  hall,
  height,
  length,
  stairs,
  width,
  wings,
  wingName,
  world,
  scale,
  secretId,
  corner,
  hatch,
  props,
  drops,
  type Prop,
  type Box,
  type Room,
  type Wing,
  type Player,
} from './layout'
import { glass, plaque, sky, surface, tiles } from './textures'
import { sources } from './items'

const basic = (map: T.Texture) => new T.MeshBasicMaterial({ map })
const lit = (map: T.Texture) => new T.MeshLambertMaterial({ map })
const flat = new T.MeshLambertMaterial()
const glow = new T.MeshBasicMaterial()
const cube = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const woodPanel = lit(
  surface(256, 512, (c) => {
    c.fillStyle = '#9b613f'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = Math.random() > 0.5 ? '#ffe2981e' : '#58251224'
      c.fillRect(Math.random() * 256, Math.random() * 512, 1, Math.random() * 230)
    }
    for (const y of [16, 130, 350, 465]) {
      c.fillStyle = '#5a3928'
      c.fillRect(0, y, 256, 3)
    }
  }),
)
const plaster = lit(
  surface(256, 256, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    for (const [x, color] of [
      [0, '#999487'],
      [0.09, '#e1ded7'],
      [0.4, '#fff9e9'],
      [0.92, '#c3beb2'],
      [1, '#8b867f'],
    ] as const)
      grad.addColorStop(x, color)
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = '#4a382916'
      c.fillRect(256 * Math.random(), 256 * Math.random(), 1, 1)
    }
  }),
)
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: surface(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 5, 64, 64, 64)
    g.addColorStop(0, '#20140db0')
    g.addColorStop(0.58, '#20140d68')
    g.addColorStop(1, '#20140d00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }),
})
const ceiling = lit(tiles('#fcfbef', 5, 5, '#8d958f', 9))
const stone = lit(tiles('#89929c', 6, 6, '#55606b', 34))
const red = lit(tiles('#bb5940', 30, 16, '#98513b', 32, true))
const cream = lit(tiles('#ffebce', 6, 7, '#cebfa9', 19))
const paving = lit(tiles('#acaaa4', 12, 12, '#726765', 43))
const ceramic = lit(tiles('#d3d2c7', 5, 5, '#9e9e98', 15))
const windowMat = basic(glass()),
  sunlight = basic(glass(true))
const dark = '#223341',
  edge = '#394a58',
  silver = '#a0b2b9',
  wood = '#b67b4d',
  leaf = '#108376',
  orange = '#ff802f'
const lamp = basic(
  surface(256, 128, (c) => {
    c.fillStyle = '#092437'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#40e1c4'
    for (let i = 0; i < 12; i++) c.fillRect(12, 10 + i * 9, 20 + Math.random() * 130, 3)
    c.fillStyle = '#37608c'
    c.fillRect(172, 0, 84, 128)
    c.strokeStyle = '#83cef6'
    c.strokeRect(181, 24, 65, 65)
    c.fillStyle = 'white'
    c.font = 'bold 32px Arial'
    c.fillText('ZY', 192, 68)
  }),
)
const labels = new Map<string, T.MeshBasicMaterial>()
type Paint = string | T.Material
export class Build {
  group = new T.Group()
  batches = new Map<T.Material, { m: T.Matrix4; c: T.Color }[]>()
  constructor(
    parent: T.Object3D,
    public sign: number = 1,
  ) {
    parent.add(this.group)
  }
  block(s: number, y: number, t: number, x: number, h: number, z: number, paint: Paint, bright = false) {
    const mat = typeof paint === 'string' ? (bright ? glow : flat) : paint
    if (!this.batches.has(mat)) this.batches.set(mat, [])
    this.batches.get(mat)!.push({
      m: new T.Matrix4().makeScale(x, h, z).setPosition(this.sign * s, y, t),
      c: new T.Color(typeof paint === 'string' ? paint : 'white'),
    })
  }
  signboard(
    s: number,
    y: number,
    t: number,
    w: number,
    face: number,
    title: string,
    sub = '',
    bg = '#11394a',
    fg = '#fff6df',
  ) {
    const key = [title, sub, bg, fg].join('/')
    if (!labels.has(key)) labels.set(key, basic(plaque(title, sub, bg, fg)))
    const mesh = new T.Mesh(plane, labels.get(key))
    mesh.scale.set(w * 0.78, w * 0.38, 1)
    mesh.position.set(this.sign * s, y, t)
    mesh.rotation.y = face < 0 ? Math.PI : 0
    this.group.add(mesh)
  }
  flush() {
    for (const [mat, arr] of this.batches) {
      const mesh = new T.InstancedMesh(cube, mat, arr.length)
      arr.forEach(({ m, c }, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = mesh.receiveShadow = mat instanceof T.MeshLambertMaterial
      this.group.add(mesh)
    }
    this.batches.clear()
  }
}
type Target = {
  p: T.Vector3
  floor: number
  door?: Room
  owner?: Room
  box?: string
  pickup?: string
  special?: 'puzzle' | 'return'
  lift?: Wing
  label: string
}
export function build(scene: T.Scene) {
  scene.background = new T.Color('#bcd4dc')
  scene.fog = new T.FogExp2(0xffedcd, 0.0045)
  sky(scene)
  scene.add(new T.HemisphereLight(0xfff7e6, 0xc3d2e0, 1.95))
  const sun = new T.DirectionalLight(0xffe1b1, 2.12)
  sun.position.set(-32, 44, 39)
  sun.target.position.set(0, 0, 8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 36, bottom: -36, near: 0.5, far: 125 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00025
  scene.add(sun, sun.target)
  const map = new T.Group()
  map.scale.set(scale, 1, scale)
  scene.add(map)
  const outdoors = new Build(map)
  outdoors.block(-4.1, 0.38, 5.85, 1.1, 0.76, 0.94, stone)
  outdoors.signboard(-4.1, 0.4, 5.37, 0.86, -1, '馆藏展台')
  courtyard(outdoors)
  connection(outdoors)
  outdoors.flush()
  const doors = new Map<Room, T.Group>(),
    targets: Target[] = []
  const floors: T.Group[][] = [[]]
  let platform!: T.Group
  let cover!: T.Group
  for (let f = 1; f <= 5; f++) {
    floors[f] = []
    for (const w of wings) {
      const base = new T.Group()
      base.position.set(-8 * w, (f - 1) * height, 0)
      base.rotation.y = w * angle(w)
      map.add(base)
      if (f === 4 && w === 1) {
        platform = makePlatform(base)
        const lid = new Build(base, -1)
        lid.block(hatch.s, height + 0.013, hatch.t, hatch.half * 2, 0.024, hatch.half * 2, oldTiles)
        lid.flush()
        cover = lid.group
      }
      const facade = new Build(base, -w),
        b = new Build(base, -w)
      floors[f].push(b.group)
      shell(facade, w, f)
      facade.flush()
      const pos = (s: number, y: number, t: number) => {
        const p = world(w, s, t)
        return new T.Vector3(p.x * scale, y + base.position.y, p.z * scale)
      }
      elevator(b, w, f)
      targets.push({ p: pos(3.5, 1.5, -2.55), floor: f, lift: w, label: '电梯' })
      for (const r of floorRooms[f].filter((r) => r.wing === w)) {
        const panel = room(b, r)
        if (r.id === secretId) {
          targets.push({
            p: pos(hatch.s + 0.46, 1.03, hatch.t + 0.36),
            floor: 4,
            owner: r,
            special: 'return',
            label: '返回',
          })
          continue
        }
        if (r.id === '5A')
          targets.push({
            p: pos(corner.s, 0.43, corner.t - 0.14),
            floor: 5,
            owner: r,
            special: 'puzzle',
            label: '旧开关',
          })
        if (panel) doors.set(r, panel)
        targets.push({ p: pos(r.door, 1.43, r.side * r.wall), floor: f, door: r, label: r.id + ' ' + r.name })
      }
      for (const prop of scenery) if (prop.floor === f && prop.wing === w) container(b, prop, false)
      for (const box of floorBoxes[f].filter((r) => r.wing === w)) {
        const { s, t, kind, y } = box,
          d = front(box)
        container(b, box)
        targets.push({
          p: pos(
            s,
            y + [0.96, 0.54, 0.77, 1.42, 0.89, 0.54, 0.27, 1, 1.32][kind],
            t - (kind === 6 ? 0.096 : 0.24) * d,
          ),
          floor: f,
          box: box.id,
          owner: box.room,
          label: sources[kind],
        })
      }
      b.flush()
    }
  }
  const pickups = drops.map((drop) => {
    const p = new T.Vector3(drop.point.x * scale, drop.y + (drop.floor - 1) * height, drop.point.z * scale)
    const group = new T.Group()
    group.position.set(drop.point.x, p.y, drop.point.z)
    if (drop.room) group.rotation.y = drop.room.wing * angle(drop.room.wing)
    map.add(group)
    targets.push({
      p: p.clone().setY(p.y + (drop.item === 'hou' ? 0.79 : 0.09)),
      floor: drop.floor,
      owner: drop.room,
      pickup: drop.id,
      label: '拾取',
    })
    return { group, drop }
  })
  const models = new Map<string, T.Group>()
  return {
    targets,
    populate(loose: Map<string, string>) {
      for (const { group, drop } of pickups) {
        group.clear()
        const item = loose.get(drop.id)
        if (!item) continue
        if (!models.has(item)) models.set(item, looseModel(item))
        group.add(models.get(item)!.clone())
      }
    },
    update(p: Player, loose: Map<string, string>, liftY: number, unlocked: boolean) {
      const visible = (f: number) =>
        f === p.floor || (p.stairs && f <= 3) || (unlocked && p.floor >= 4 && f >= 4)
      platform.position.y = liftY - 3 * height
      platform.visible = unlocked
      cover.visible = !unlocked
      for (const { group, drop } of pickups) group.visible = visible(drop.floor) && loose.has(drop.id)
      for (let f = 1; f <= 5; f++) for (const g of floors[f]) g.visible = visible(f)
      doors.forEach((panel, r) => {
        panel.visible = !r.open
      })
    },
  }
}
// The structural slabs, floor finish and ceiling share the same through-opening.
function aroundLift(
  b: Build,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  h: number,
  mat: Paint,
) {
  const { s, t, half: r } = hatch
  function slab(left: number, right: number, back: number, front: number) {
    b.block((left + right) / 2, y, (back + front) / 2, right - left, h, front - back, mat)
  }
  slab(x0, s - r, z0, z1)
  slab(s + r, x1, z0, z1)
  slab(s - r, s + r, z0, t - r)
  slab(s - r, s + r, t + r, z1)
}
function makePlatform(parent: T.Group) {
  const b = new Build(parent, -1)
  const { s, t, half: r } = hatch
  const block = b.block.bind(b)
  block(s, -0.112, t, 2 * r, 0.26, 2 * r, dark)
  block(s, 0.02, t, 2 * r - 0.055, 0.02, 2 * r - 0.055, edge)
  for (let j = -5; j <= 5; j++) block(s + j * 0.087, 0.033, t, 0.008, 0.008, 0.92, silver)
  for (const k of [-1, 1]) {
    block(s + k * 0.51, 0.035, t, 0.035, 0.012, 1.05, orange, true)
    block(s, 0.035, t + k * 0.51, 0.99, 0.012, 0.035, orange, true)
    for (let i = -4; i <= 4; i++) block(s + i * 0.106, 0.044, t + k * 0.51, 0.041, 0.01, 0.038, dark)
  }
  // The control rides the deck. Reversing direction keeps the same physical switch.
  block(s + 0.48, 0.57, t + 0.42, 0.11, 1.13, 0.1, dark)
  block(s + 0.48, 1.025, t + 0.36, 0.095, 0.17, 0.046, '#ffc551', true)
  block(s + 0.48, 0.76, t + 0.365, 0.062, 0.18, 0.018, silver)
  b.flush()
  return b.group
}
function shell(b: Build, w: Wing, f: number) {
  const l = length(w),
    d = depth,
    h = height,
    mat = f < 3 ? stone : cream
  const box = b.block.bind(b)
  const cut = f <= 3 ? 2.8 : 0
  for (const [y, thickness, col] of [
    [-0.1, 0.2, '#999588'],
    [h - 0.19, 0.16, '#edece3'],
  ] as const) {
    if (w === 1 && ((f === 5 && y < 0) || (f === 4 && y > 0))) aroundLift(b, 0, l, -d, d, y, thickness, col)
    else box((l + cut) / 2, y, 0, l - cut, thickness, d * 2, col)
    if (cut) box(cut / 2, y, -2.45, cut, thickness, d + 2.5, col)
  }
  box(l, 1.87, 0, 0.24, h, d * 2, mat)
  box(3.5, 1.88, -d, 7, h, 0.22, red)
  // Two red masonry towers flanking the open terrace.
  if (f <= 3) {
    box(1.4, 1.9, 2.68, 2.85, h, 0.17, red)
    box(3.2, 1.9, d - 0.27, 1.15, h, 0.75, red)
  } else {
    for (let j = 0; j < 2; j++) box(1 + j * 0.9, 1.88, d + 0.16, 0.36, 2.45, 0.06, windowMat)
  }
  box((7 + cut) / 2, 1.87, d, 7 - cut, h, 0.28, red)
  box(cut, 1.86, 5, 0.18, h, 4.85, red)
  box(0.03, 1.87, -4.6, 0.19, h, 5.6, red)
  if (f > 3) box(0.04, 1.87, 0.4, 0.2, h, 5, red)
  else box(0.04, 3, 0, 0.2, 1.36, 4, red)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) box(4.1 + i * 0.65, 0.77 + j * 0.83, d + 0.15, 0.35, 0.45, 0.05, windowMat)
  for (const side of [-1, 1]) {
    const k = width(w) / 2
    for (let i = 0; i < (l - 7) / k - 0.01; i++) {
      const s = 7 + (i + 0.5) * k
      const feature = i === (w === 1 ? 11 : 3) && side === 1
      const ww = k * (feature ? 0.98 : 0.64)
      box(s, 1.83, side * d, k, h, 0.18, mat)
      box(s, feature ? 1.9 : 1.95, side * (d + 0.11), ww, feature ? h : 2.18, 0.08, windowMat)
      if (feature) {
        for (const j of [-1, 1])
          box(s + j * (ww / 2 - 0.12), 1.9, side * (d + 0.24), 0.24, h, 0.26, f > 2 ? orange : dark)
        if (f === 5 || f === 3) box(s, f === 5 ? 3.59 : 0.17, side * (d + 0.25), ww, 0.32, 0.23, orange)
      } else {
        box(s, 0.8, side * (d + 0.18), ww + 0.2, 0.14, 0.32, '#bcb8ae')
        box(s - k / 2, 1.89, side * (d + 0.12), 0.34, h, 0.39, mat)
        box(s + k * 0.41, 1.62, side * (d + 0.13), 0.55, 2.32, 0.09, '#7a8183')
        for (let a = 0; a < 8; a++)
          box(s + k * 0.41, 0.61 + a * 0.25, side * (d + 0.21), 0.6, 0.065, 0.14, silver)
        box(s, 3.44, side * (d + 0.17), k, 0.21, 0.39, f < 3 ? edge : '#d8cdbd')
      }
    }
    if (f === 5 || f === 2) box((l + 7) / 2, h - 0.06, side * (d + 0.18), l - 7, 0.26, 0.5, '#566370')
  }
  if (f === 5) box(l / 2, h + 0.1, 0, l + 0.5, 0.22, d * 2 + 0.6, '#48515b')
}
function elevator(b: Build, w: Wing, f: number) {
  const box = b.block.bind(b)
  for (const j of [-1, 1]) box(7, 1.8, j * 2.27, 0.16, 3.6, 0.96, plaster)
  box(3.5, 0.005, 0, 7, 0.02, 5, ceramic)
  box(3.5, 1.8, -2.65, 7, 3.6, 0.2, stone)
  box(3.5, 1.44, -2.51, 1.66, 2.88, 0.17, dark)
  for (const j of [-1, 1]) {
    box(3.5 + j * 0.361, 1.31, -2.41, 0.704, 2.62, 0.07, silver)
    box(3.5 + j * 0.79, 1.4, -2.37, 0.05, 2.78, 0.03, '#82ffe1', true)
  }
  box(4.55, 1.35, -2.48, 0.23, 0.53, 0.1, dark)
  box(4.55, 1.38, -2.41, 0.1, 0.11, 0.05, '#ffd37e', true)
  b.signboard(3.5, 3.11, -2.36, 1.49, 1, '▲ 电梯  ' + f + 'F', '', dark, '#89ffe2')

  if (f < 5) {
    box(3.5, 1.8, 2.65, 7, 3.6, 0.2, red)
    b.signboard(
      3.5,
      1.85,
      2.54,
      3,
      -1,
      wingName(w) + '  /  ' + f + 'F',
      w === 1 ? '01 – 18    实验区' : '19 – 24    办公区',
    )
  }
  for (let s = 2; s < length(w); s += 3.2) {
    box(s, 0.011, 0, 3.2, 0.02, 3.6, ceramic)
    box(s, 3.54, 0, 3.2, 0.06, 3.68, ceiling)
    box(s, 3.49, 0, 1.89, 0.05, 0.55, silver)
    box(s, 3.48, 0, 1.76, 0.08, 0.43, '#fffdee', true)
    for (const d of [-1, 1]) box(s, 0.028, d * 1.39, 3.21, 0.01, 0.07, leaf)
  }
  for (let j = 8; j < length(w); j += 12) {
    for (const k of [-1, 1]) box(j, 3.46, 0.55 * k, 0.025, 0.18, 0.025, dark)
    box(j, 3.15, 0, 0.1, 0.43, 1.35, leaf)
    box(j, 3.15, 0, 0.13, 0.09, 1.04, '#b0ffcc', true)
  }
}
function room(b: Build, r: Room) {
  const { s, side: d, size, door, wall: a, active } = r
  const box = b.block.bind(b)
  const t = d * a
  const doorPanel = active ? new Build(b.group, b.sign) : b
  if (r.id !== secretId) {
    for (const [lo, hi] of [
      [s - size / 2, door - 0.49],
      [door + 0.49, s + size / 2],
    ]) {
      box((lo + hi) / 2, 1.8, t, hi - lo, 3.6, 0.2, plaster)
      box((lo + hi) / 2, 0.48, t, hi - lo, 0.96, 0.22, '#abd0c9')
      box((lo + hi) / 2, 0.11, t, hi - lo, 0.22, 0.25, edge)
      box((lo + hi) / 2, 1, t, hi - lo, 0.08, 0.24, leaf)
    }
    box(door, 3, t, 0.99, 1.32, 0.2, '#ebe6db')
    for (const j of [-1, 1]) box(door + j * 0.51, 1.24, t, 0.095, 2.48, 0.27, dark)
    box(door, 2.45, t, 1.12, 0.12, 0.27, dark)
    b.signboard(
      door,
      2.87,
      t - d * 0.12,
      1.26,
      -d,
      r.id,
      active ? r.name : '未开放',
      active ? '#005963' : '#4b5660',
    )
    const panel = doorPanel
    panel.block(door, 1.19, t, 0.97, 2.38, 0.12, active ? woodPanel : '#697581')
    panel.block(door, 1.68, t, 0.69, 0.66, 0.145, dark)
    panel.block(door, 1.68, t, 0.63, 0.57, 0.15, active ? '#92c6cd' : '#495764')
    panel.block(door + 0.32, 1.02, t, 0.2, 0.07, 0.23, silver)
    panel.block(door + 0.37, 1.21, t, 0.11, 0.09, 0.19, active ? '#60ffb6' : '#ff7060', true)
    if (!active) return
    panel.flush()
  }
  if (r.id === secretId) aroundLift(b, 0, 7, a, depth, 3.54, 0.06, '#232120')
  else box(s, 3.54, (d * (a + depth)) / 2, size, 0.06, depth - a, ceiling)
  if (r.id === '5A') aroundLift(b, 0, 7, a, depth, 0.013, 0.024, oldTiles)
  else box(s, 0.013, (d * (a + depth)) / 2, size, 0.024, depth - a, r.id === secretId ? marble : ceramic)
  for (const j of [-1, 1]) box(s + (j * size) / 2, 1.8, (d * (a + depth)) / 2, 0.16, 3.6, depth - a, plaster)
  const special = r.id === '5A' || r.id === secretId
  if (r.id === '5A') office(b)
  else if (r.id === secretId) treasury(b)
  if (!special) {
    box(s, 1.92, d * 7.28, size * 0.72, 2.25, 0.09, sunlight)
    box(s, 0.76, d * 7.18, size * 0.75, 0.11, 0.3, '#dad7cd')
    box(s, 3.43, d * 4.68, 1.26, 0.06, 0.25, '#fffced', true)
  }
  if (r.id !== secretId) b.signboard(door, 2.82, t + d * 0.13, 1.7, d, '出口  EXIT', '', leaf)
  const lab = r.name === '实验机房'
  if (!special)
    for (const side of [-1, 1]) {
      const x = s + side * (size / 2 - 0.1)
      box(x, 0.1, (d * (a + depth)) / 2, 0.065, 0.19, depth - a, edge)
      box(x, 2.03, d * 4.4, 0.055, 1.68, 2.36, dark)
      box(x - side * 0.04, 2.03, d * 4.4, 0.05, 1.55, 2.22, lab ? '#245953' : '#a47746')
      for (let j = 0; j < 6; j++) {
        const col = j % 3,
          row = Math.floor(j / 3)
        box(
          x - side * 0.07,
          1.7 + row * 0.67,
          d * (3.75 + col * 0.65),
          0.025,
          0.54,
          0.44,
          j % 3 ? '#fff7d5' : '#e9ece2',
        )
        for (let k = 0; k < 5; k++)
          box(
            x - side * 0.085,
            1.6 + row * 0.67 + 0.073 * k,
            d * (3.75 + col * 0.65),
            0.008,
            0.017,
            k === 4 ? 0.15 : 0.32,
            edge,
          )
      }
    }
  for (const prop of props.filter((q) => q.room === r)) furnish(b, prop)
  if (!special)
    for (const x of [-1, 1]) box(s + x * size * 0.28, 3.43, d * 5.2, 1.2, 0.06, 0.24, '#fff9de', true)
  if (r.id === '5A') {
    box(corner.s, 0.35, corner.t, 0.25, 0.69, 0.25, '#88624d')
    for (let j = 0; j < 5; j++)
      box(
        corner.s + 0.05 * Math.sin(j * 3),
        0.93 + 0.05 * j,
        corner.t + 0.07 * Math.cos(j),
        0.12,
        0.56,
        0.12,
        '#3b7654',
      )
    box(corner.s, 0.41, corner.t - 0.14, 0.14, 0.16, 0.018, edge)
    box(corner.s, 0.44, corner.t - 0.152, 0.043, 0.04, 0.01, '#f5c865', true)
  }
  if (r.id === secretId) {
    const { s: cx, t: cz, half: rim } = hatch
    for (const k of [-1, 1]) {
      // Steel jambs cover the exposed edges of the overlapping ceiling layers.
      box(cx + k * rim, 3.61, cz, 0.033, 0.44, 2 * rim, edge)
      box(cx, 3.61, cz + k * rim, 2 * rim, 0.44, 0.033, edge)
      for (const y of [3.43, 3.77]) {
        box(cx + k * (rim - 0.018), y, cz, 0.012, 0.034, 2 * rim, silver)
        box(cx, y, cz + k * (rim - 0.018), 2 * rim, 0.034, 0.012, silver)
      }
      for (let n = -4; n <= 4; n++) {
        const mat = n % 2 ? dark : orange
        box(cx + k * (rim - 0.018), 3.6, cz + n * 0.117, 0.02, 0.071, 0.095, mat, true)
        box(cx + n * 0.117, 3.6, cz + k * (rim - 0.018), 0.095, 0.071, 0.02, mat, true)
      }
      const x = hatch.s + k * 0.61
      box(x, 1.8, hatch.t + 0.54, 0.065, 3.6, 0.09, dark)
      for (let i = 0; i < 9; i++)
        box(x, 0.18 + i * 0.4, hatch.t + 0.49, 0.052, 0.095, 0.02, i % 3 === 0 ? '#ffbf43' : silver, true)
    }
    box(hatch.s, 0.032, hatch.t, hatch.half * 2, 0.01, hatch.half * 2, dark)
  }
  return r.id === secretId ? undefined : doorPanel.group
}
function furnish(b: Build, q: Prop) {
  const { s, t, w, d, kind } = q,
    box = b.block.bind(b),
    side = Math.sign(t)
  if (kind === 'container' || kind === 'plant') return
  box(s, kind === 'plinth' ? 0.048 : 0.039, t, w + 0.4, 0.002, d + 0.5, shadow)
  if (kind === 'oldDesk') return metalDesk(b, s, t, w)
  if (kind === 'plinth' || kind === 'ornament') return plinth(b, s, t, kind === 'ornament')
  if (kind === 'shelf') {
    for (const j of [-1, 1]) box(s, 1.21, t + j * (d / 2 - 0.025), w, 2.4, 0.05, wood)
    for (let i = 0; i < 5; i++) box(s, 0.12 + i * 0.5, t, w, 0.06, d, woodPanel)
    for (let j = 0; j < 12; j++)
      box(s, 0.36, t - 0.69 + j * 0.117, w * 0.8, 0.38, 0.087, [leaf, edge, '#92574d', '#c5a654'][j % 4])
    for (const j of [-1, 1]) box(s, 1.88, t + j * 0.53, w * 0.75, 0.35, 0.53, '#aa9377')
    return
  }
  if (kind === 'sofa') {
    box(s, 0.28, t, w, 0.51, d, '#593e33')
    box(s, 0.76, t - 0.24, w, 0.66, 0.15, '#875a3b')
    for (let j = -1; j <= 1; j++) box(s + j * 0.61, 0.52, t + 0.05, 0.59, 0.14, 0.46, '#ae8061')
    return
  }
  const h = kind === 'tea' ? 0.54 : 0.76
  box(s, h, t, w, 0.1, 0.53, kind === 'bench' ? '#d6c8b7' : wood)
  for (const j of [-1, 1]) box(s + j * (w * 0.5 - 0.09), h / 2, t, 0.05, h, 0.47, edge)
  if (kind === 'tea') return
  for (const off of kind === 'bench' ? [-0.73, 0, 0.73] : [0]) {
    const x = s + off
    box(x, 0.44, t + side * 0.32, 0.27, 0.12, 0.22, dark)
    box(x, 0.7, t + side * 0.414, 0.27, 0.57, 0.05, kind === 'bench' ? '#33688b' : edge)
    box(x, 0.23, t + side * 0.32, 0.067, 0.46, 0.062, edge)
    if (kind === 'bench' && s === q.room.s + 0.74 && Math.abs(t) < 4 && off !== 0) continue
    box(x, 1.21, t + side * 0.09, 0.46, 0.57, 0.06, dark)
    box(x, 1.21, t + side * 0.055, 0.42, 0.5, 0.014, lamp)
    box(x, 0.89, t + side * 0.09, 0.06, 0.19, 0.06, edge)
    box(x, 0.83, t - side * 0.1, 0.32, 0.04, 0.094, dark)
    box(x + 0.212, 0.83, t - side * 0.1, 0.052, 0.04, 0.072, edge)
    box(x + 0.19, 0.35, t, 0.125, 0.61, 0.27, dark)
    box(x + 0.19, 0.52, t - side * 0.14, 0.09, 0.024, 0.01, '#7cede5', true)
  }
}
function front(q: Box) {
  return q.room.id === secretId && q.t < 4 ? -1 : Math.sign(q.t)
}
function container(b: Build, q: Box, interactive = true) {
  if (q.kind === 8) {
    b.signboard(q.s, 2.36, 3.04, 0.68, 1, '保管柜', '', '#211e17', '#ffd27a')
    b.block(q.s, 2.19, 3.01, 1.52, 0.037, 0.044, '#ffd776', true)
    return
  }
  const { s, t, y, kind } = q,
    d = front(q),
    box = b.block.bind(b)
  const body = (x: number, h: number, z: number, w: number, a: number, l: number, c: Paint, light = false) =>
    box(s + x, y + h, t + d * z, w, a, l, c, light)
  const base = ['#415567', '#34524c', '#303139', '#19222e', '#92613f', '#65563b', '#28404a', '#36363d'][kind]
  const h = [1.58, 0.82, 1.22, 2.35, 1.12, 0.74, 0.56, 1.65][kind]
  if (!y) body(0, 0.043, 0, 1, 0.002, 0.8, shadow)
  if (kind === 6) {
    body(0, 0.26, 0, 0.25, 0.49, 0.16, base)
    body(0, 0.21, -0.098, 0.21, 0.24, 0.055, '#566457')
    body(0, 0.52, 0, 0.12, 0.08, 0.058, edge)
    for (const j of [-1, 1]) body(j * 0.086, 0.28, -0.087, 0.02, 0.4, 0.035, '#ad895a')
    body(0, 0.35, -0.129, 0.15, 0.035, 0.01, '#ffcf55', true)
    return
  }
  body(0, h / 2, 0, kind === 4 ? 0.88 : 0.6, h, 0.45, base)
  if (kind === 3) {
    for (let k = 0; k < 10; k++) {
      body(0, 0.18 + k * 0.217, -0.23, 0.54, 0.174, 0.034, edge)
      for (let j = 0; j < 5; j++) body(-0.21 + j * 0.047, 0.18 + k * 0.217, -0.25, 0.025, 0.12, 0.02, dark)
      body(0.217, 0.18 + k * 0.217, -0.252, 0.031, 0.036, 0.012, k % 2 ? '#64fcc3' : '#ffc347', true)
    }
  } else if (kind === 4) {
    body(0, h, 0, 1, 0.1, 0.52, wood)
    body(0, h + 0.2, 0.12, 0.4, 0.32, 0.05, dark)
    body(0, h + 0.21, 0.084, 0.37, 0.27, 0.035, lamp)
  } else if (kind === 0) {
    for (let k = 0; k < 4; k++) {
      body(0, 0.21 + k * 0.38, -0.23, 0.55, 0.341, 0.022, '#71848e')
      body(0, 0.21 + k * 0.38, -0.26, 0.18, 0.063, 0.036, dark)
    }
  } else if (kind === 2 || kind === 7) {
    body(0, h * 0.48, -0.23, 0.51, h * 0.79, 0.05, edge)
    body(0.11, h * 0.43, -0.27, 0.14, 0.34, 0.04, dark)
    for (let k = 0; k < 9; k++)
      body(
        0.074 + (k % 3) * 0.036,
        h * 0.36 + Math.floor(k / 3) * 0.09,
        -0.3,
        0.02,
        0.042,
        0.02,
        interactive ? '#76c7b8' : dark,
        interactive,
      )
    body(-0.125, h * 0.43, -0.28, 0.04, 0.37, 0.06, silver)
  } else {
    body(0, h, 0, 0.65, 0.11, 0.49, edge)
    for (const j of [-1, 1]) body(j * 0.211, h - 0.087, -0.24, 0.07, 0.21, 0.057, '#c09843')
  }
  if (q.room.id === secretId) {
    for (const k of [-1, 1]) body(k * 0.286, h / 2, -0.25, 0.032, h, 0.037, '#b38a55')
  }
  if (!interactive) return
  body(0, h + 0.026, -0.205, 0.45, 0.048, 0.022, '#ffcd4e', true)
  b.signboard(s, y + h * 0.78, t - 0.284 * d, 0.5, -d, sources[kind], '', '#142631', '#ffda74')
}
function looseModel(item: string) {
  const root = new T.Group(),
    b = new Build(root),
    box = b.block.bind(b)
  if (['gpu', 'cube', 'medal', 'seal', 'pen', 'core'].includes(item)) {
    const brass = '#f4ba55'
    switch (item) {
      case 'seal':
        box(0, 0.095, 0, 0.243, 0.149, 0.24, '#d63027')
        box(0, 0.185, 0, 0.25, 0.043, 0.25, brass)
        box(0, 0.253, 0, 0.108, 0.135, 0.108, '#ae2117')
        box(0, 0.333, 0, 0.157, 0.045, 0.157, '#f05632')
        break
      case 'cube': {
        const crystal = new T.Mesh(
          new T.OctahedronGeometry(0.27),
          new T.MeshNormalMaterial({ flatShading: true }),
        )
        crystal.scale.set(1 / scale, 1.17, 1 / scale)
        crystal.position.y = 0.36
        root.add(crystal)
        box(0, 0.052, 0, 0.18, 0.073, 0.18, brass)
        break
      }
      case 'medal': {
        const coin = new T.Mesh(
          new T.CylinderGeometry(0.205, 0.205, 0.063, 32),
          new T.MeshBasicMaterial({ color: brass }),
        )
        coin.position.y = 0.25
        coin.rotation.x = Math.PI / 2
        coin.scale.set(1 / scale, 1 / scale, 1)
        root.add(coin)
        box(0, 0.25, 0.022, 0.109, 0.033, 0.014, wood)
        box(0, 0.25, 0.022, 0.016, 0.217, 0.014, wood)
        box(0, 0.049, 0, 0.17, 0.054, 0.12, dark)
        break
      }
      case 'gpu':
        box(0, 0.104, 0, 0.388, 0.16, 0.174, edge)
        for (const x of [-0.1, 0.1]) {
          box(x, 0.196, 0, 0.148, 0.03, 0.143, dark)
          for (let i = 0; i < 5; i++) box(x + i * 0.025 - 0.05, 0.216, 0, 0.008, 0.018, 0.108, silver)
        }
        break
      case 'core':
        box(0, 0.051, 0, 0.178, 0.063, 0.178, brass)
        box(0, 0.095, 0, 0.127, 0.032, 0.127, '#fb3723', true)
        break
      case 'pen':
        box(0, 0.039, 0, 0.18, 0.037, 0.038, dark)
        box(0.08, 0.041, 0, 0.041, 0.041, 0.04, brass)
    }
  } else if (item === 'hou') {
    const bronze = '#477768'
    box(0, 0.78, 0, 0.73, 0.74, 0.51, bronze)
    for (const j of [-1, 1]) {
      box(0.29 * j, 1.33, 0, 0.064, 0.38, 0.29, bronze)
      for (const k of [-1, 1]) box(j * 0.27, 0.21, k * 0.19, 0.095, 0.44, 0.09, bronze)
    }
    for (const y of [0.44, 1.14]) box(0, y, 0, 0.78, 0.079, 0.55, '#8a9e75')
    for (let j = -4; j <= 4; j++) box(j * 0.079, 0.78, 0.26, 0.04, 0.45, 0.027, '#648573')
  } else if (item === 'coffee') {
    box(0, 0.14, 0, 0.083, 0.26, 0.08, '#ad4936')
    box(0, 0.25, 0, 0.09, 0.04, 0.09, silver)
  } else if (item === 'pi' || item === 'ram' || item === 'radar') {
    box(0, 0.04, 0, 0.24, 0.063, 0.156, item === 'radar' ? dark : '#16824a')
    for (let i = 0; i < 5; i++)
      box(-0.072 + i * 0.036, 0.082, 0, 0.026, 0.035, 0.1, item === 'radar' ? '#ffb942' : dark)
    box(0.112, 0.08, 0, 0.043, 0.08, 0.12, silver)
  } else {
    box(0, 0.054, 0, 0.25, 0.095, 0.174, item === 'book' ? '#a96237' : edge)
    box(-0.015, 0.108, 0, 0.17, 0.018, 0.075, item === 'gpu' ? orange : '#d5dfe3')
  }
  box(0, 0.017, 0, item === 'hou' ? 0.88 : 0.285, 0.016, item === 'hou' ? 0.63 : 0.198, '#ffe28c', true)
  b.flush()
  return root
}
function connection(b: Build) {
  const box = b.block.bind(b),
    h = height
  for (let i = 0; i < 3; i++) {
    const y = i * h
    box(0, y - 0.12, 2.68, 18, 0.24, 9.44, '#a49a8a')
    for (let j = -1; j <= 1; j++)
      for (let k = 0; k < 2; k++)
        box(j * 5.7, y + 0.015, 0.5 + 4.59 * k, 5.7, 0.03, 4.59, i === 2 ? paving : ceramic)
    if (i === 2) continue
    box(0, y + h / 2, -1.9, 19, h, 0.18, stone)
    box(0, y + 1.91, -1.76, 5.75, 2.04, 0.08, dark)
    b.signboard(
      0,
      y + 1.91,
      -1.7,
      5.5,
      1,
      '← 实验区  |  办公区 →',
      '01 – 18    /    ' + (i + 1) + 'F    /    19 – 24',
    )
    for (const k of [-1, 1]) {
      box(k * 6.56, y + 1.86, 4.61, 0.22, h, 5.62, red)
      box(k * 4.32, y + 1.86, 7.4, 4.56, h, 0.23, red)
      box(k * 4.27, y + 1.9, 7.53, 2.8, 2.4, 0.09, windowMat)
      box(k * 4.27, y + 1.9, 7.26, 2.8, 2.4, 0.09, sunlight)
      box(3 * k, y + 3.54, 2.5, 2.1, 0.09, 0.45, '#fffdee', true)
    }
  }
  box(0, 5.45, 7.39, 4.2, 4.04, 0.23, windowMat)
  for (const k of [-1, 1]) box(k * 2.05, 1.8, 7.39, 0.17, 3.6, 0.4, dark)
  box(0, 3.52, 8.27, 5.94, 0.17, 2.28, dark)
  box(0, 3.4, 8.88, 4.9, 0.06, 0.19, '#fff2ca', true)
  b.signboard(0, 4.36, 7.56, 4.8, 1, '计算机学科楼', '湛油大学    /    ZY UNIVERSITY', '#173141', '#ffdf9e')
  b.signboard(0, 2.99, 7.22, 2.3, -1, '庭院出口', '', leaf)
  // The canopy is above roof height and never acts as a playable bridge.
  box(0, 19.1, -0.4, 17, 0.62, 5.5, cream)
  for (let x = -7; x <= 7; x++) box(x, 18.76, -0.4, 0.05, 0.08, 5.49, '#a59985')
  for (const k of [-1, 1]) {
    box(k * 7.18, 3.8, 7.34, 1.48, 7.6, 0.45, red)
    box(k * 6.55, 3.8, 6, 0.35, 7.6, 2.9, red)
    for (const y of [0.53, 1.06]) {
      const rail = new T.Mesh(cube, new T.MeshLambertMaterial({ color: y === 0.53 ? edge : silver }))
      rail.position.set(stairs.x + k * 1.46, 3.8 + y, 14.4)
      rail.scale.set(0.079, 0.085, Math.hypot(14, 7.6))
      rail.rotation.x = Math.atan2(7.6, 14)
      b.group.add(rail)
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = stairs.x,
      z = stairs.bottom - ((i + 0.5) * 14) / 45,
      y = ((i + 1) * 2 * h) / 45
    box(x, y / 2, z, 3, y, 0.32, stone)
    box(x, y, z + 0.12, 3, 0.035, 0.06, '#e1d6c4')
    for (const j of [-1, 1]) {
      if (i % 2 === 0) box(x + j * 1.46, y + 0.5, z, 0.057, 1, 0.063, edge)
    }
  }
  for (const [start, end] of [
    [-6.6, 2.17],
    [5.13, 6.6],
  ]) {
    for (let j = start; j <= end; j += 0.67) box(j, 8.15, 7.39, 0.054, 1.13, 0.054, dark)
    for (const y of [7.9, 8.69]) box((start + end) / 2, y, 7.39, end - start, 0.068, 0.09, silver)
  }
  box(0, 8.1, -1.89, 19, 1, 0.2, red)
  for (const j of [-1, 1]) box(6.55 * j, 8.1, 4.58, 0.17, 1, 5.58, red)
}
function courtyard(b: Build) {
  const box = b.block.bind(b)
  const grass = lit(tiles('#778744', 1, 1, '#788341', 82))
  box(0, -0.23, 15, 160, 0.4, 130, grass)
  for (let x = -3; x <= 3; x++) for (let z = -1; z < 5; z++) box(x * 9, -0.105, z * 9, 9, 0.204, 9, paving)
  for (let j = -3; j <= 3; j++) box(j * 6, -0.011, 24, 0.21, 0.03, 26, edge)
  for (let j = 0; j < 4; j++) box(0, -0.012, 12 + j * 7, 44, 0.03, 0.2, edge)
  const ex = exit.x,
    ez = exit.z
  const ring = new T.Mesh(
    new T.RingGeometry(exit.r - 0.16, exit.r, 72),
    new T.MeshBasicMaterial({ color: 0x47ffb6 }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.set(ex, 0.04, ez)
  b.group.add(ring)
  for (const a of [-1, 1]) {
    box(ex + a * 2, 1.61, ez - 2.1, 0.14, 3.2, 0.14, dark)
    box(ex + a * 2, 1.6, ez - 2.01, 0.08, 3, 0.07, '#50ffbe', true)
  }
  for (const j of [-1, 1])
    b.signboard(
      ex,
      3.32,
      ez - 2.1 + j * 0.02,
      4,
      j,
      '庭院撤离点',
      'EXTRACTION  /  03 S',
      '#036547',
      '#d2fff1',
    )
  const leaves = surface(256, 256, (c) => {
    for (let i = 0; i < 1150; i++) {
      const a = Math.random() * Math.PI * 2,
        d = 116 * Math.pow(Math.random(), 0.68)
      const v = Math.round(130 + 125 * Math.random())
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      c.beginPath()
      c.ellipse(
        128 + d * Math.cos(a),
        128 + d * Math.sin(a),
        3 + Math.random() * 6,
        2 + Math.random() * 4,
        a * 5,
        0,
        Math.PI * 2,
      )
      c.fill()
    }
  })
  const foliage = new T.MeshLambertMaterial({ map: leaves, side: T.DoubleSide, alphaTest: 0.38 })
  const treeGeometry = new T.PlaneGeometry(2.3, 2.3)
  const canopy = new T.InstancedMesh(treeGeometry, foliage, 3600)
  const rotation = new T.Matrix4(),
    transform = new T.Matrix4()
  const tuft = (x: number, y: number, z: number, r: number, color: string) => {
    for (let j = 0; j < 2; j++) {
      rotation.makeRotationFromEuler(
        new T.Euler(Math.random() - 0.5, Math.PI * 0.5 * j + Math.random() * 0.5, Math.random() * 2),
      )
      transform
        .makeScale(r, r * 0.9, r)
        .multiply(rotation)
        .setPosition(x, y, z)
      canopy.setMatrixAt(index, transform)
      canopy.setColorAt(index++, new T.Color(color))
    }
  }
  let index = 0
  const tree = (x: number, z: number, h: number) => {
    box(x, h * 0.34, z, 0.42, h * 0.68, 0.42, '#5c493c')
    box(x, 0.06, z, h * 0.85, 0.001, h * 0.72, shadow)
    for (let i = 0; i < 31; i++) {
      const r = h * (0.095 + 0.12 * Math.random())
      const angle = i * 2.4,
        d = Math.random() * h * 0.28
      tuft(
        x + Math.cos(angle) * d,
        h * (0.64 + Math.random() * 0.28) - d * 0.28,
        z + Math.sin(angle) * d,
        r,
        ['#798a38', '#789d44', '#c9ca43', '#a7c94e', '#629238', '#dec455'][i % 6],
      )
    }
  }
  for (const k of [-1, 1]) {
    for (const [u, z] of [
      [23, 23],
      [23, 31],
      [17, 38],
      [9, 38],
      [2, 38],
      [27, 18],
    ]) {
      const x = k * u
      box(x, 0.24, z, 4, 0.51, 4, stone)
      box(x, 0.51, z, 3.74, 0.1, 3.74, grass)
      tree(x, z, 7 + Math.random() * 4)
      for (let i = 0; i < 25; i++)
        box(
          x + Math.random() * 3 - 1.5,
          0.69,
          z + Math.random() * 3 - 1.5,
          0.74,
          Math.random() * 0.7,
          0.74,
          i % 3 ? '#698439' : '#9d9d41',
        )
    }
    for (let i = 0; i < 9; i++) tree(i * k * 5, 42 + Math.random() * 5, 8 + Math.random() * 8)
    for (let j = 0; j < 3; j++) {
      const x = k * (6 + j * 14)
      box(x, 5, 54, 13, 10, 11, cream)
      for (let y = 1; y < 11; y += 3.4)
        for (let m = -2; m < 3; m++) box(x + 2.42 * m, y, 48.39, 1.9, 1.7, 0.12, windowMat)
    }
    for (let i = 0; i < 4; i++) {
      const x = k * (13 + i * 3),
        z = 36.4
      box(x, 0.23, z, 2.96, 0.46, 0.55, stone)
      box(x, 0.49, z, 2.95, 0.08, 0.61, wood)
    }
  }
  for (const k of [-1, 1]) {
    const x = k * 13.5
    box(x, 0.24, 25, 4.4, 0.5, 9.6, stone)
    box(x, 0.505, 25, 4.1, 0.05, 9.3, grass)
    tree(x, 22.9, 8.5)
    tree(x, 27.5, 7.2)
    for (let j = 0; j < 175; j++) {
      const z = 20.65 + Math.random() * 8.7
      const size = 0.24 + Math.random() * 0.28
      tuft(
        x + (Math.random() - 0.5) * 3.4,
        0.84,
        z,
        size * 1.3,
        ['#4a651c', '#bdaf27', '#78983c', '#97b834', '#e9b42b'][j % 5],
      )
    }
    const pole = x - k * 1.75
    box(pole, 2.93, 25, 0.12, 5.82, 0.12, edge)
    box(pole, 5.65, 25, 0.7, 0.19, 0.7, dark)
    box(pole, 5.47, 25, 0.48, 0.24, 0.48, '#fff5d9', true)
    box(pole, 4.65, 25, 1.6, 0.055, 0.055, dark)
    for (const j of [-1, 1]) {
      box(pole + j * 0.44, 3.55, 25, 0.64, 2.1, 0.04, j === 1 ? '#075269' : '#bd5524')
      for (const a of [-1, 1]) b.signboard(pole + j * 0.44, 3.57, 25 + a * 0.03, 0.61, a, 'Z Y')
    }
  }
  canopy.count = index
  canopy.castShadow = canopy.receiveShadow = true
  b.group.add(canopy)
}

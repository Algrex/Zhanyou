import * as T from 'three'
import type { Build } from './world'
import { scale } from './layout'
import { surface, tiles, glass } from './textures'

const matte = (map: T.Texture) => new T.MeshLambertMaterial({ map })
const light = (map: T.Texture) => new T.MeshBasicMaterial({ map })
const iron = '#4f565b',
  gold = '#d9a557',
  walnut = '#4c2b20',
  ink = '#122526',
  bright = '#ffda89'
const plane = new T.PlaneGeometry()
function picture(
  b: Build,
  s: number,
  y: number,
  t: number,
  w: number,
  h: number,
  mat: T.Material,
  ry = Math.PI,
) {
  const mesh = new T.Mesh(plane, mat)
  mesh.scale.set(w, h, 1)
  mesh.position.set(b.sign * s, y, t)
  mesh.rotation.y = ry
  b.group.add(mesh)
}

const worn = matte(
  surface(1024, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    for (const [p, color] of [
      [0, '#91958f'],
      [0.1, '#d2d2c6'],
      [0.66, '#dadad1'],
      [0.665, '#777f79'],
      [0.68, '#a7b5ae'],
      [1, '#8d9a94'],
    ] as const)
      g.addColorStop(p, color)
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 384)
    for (let i = 0; i < 13000; i++) {
      c.fillStyle = i % 2 ? '#45433c19' : '#fffef138'
      c.fillRect(Math.random() * 1024, Math.random() * 384, Math.random() * 3, 2)
    }
    for (const [x, y] of [
      [80, 90],
      [194, 341],
      [882, 32],
      [742, 254],
      [430, 359],
      [830, 320],
    ]) {
      for (let j = 0; j < 64; j++) {
        const a = Math.random() * Math.PI * 2,
          d = Math.random() * 30
        c.fillStyle = j % 2 ? '#56514a35' : '#eee9d456'
        c.fillRect(x + Math.sin(a) * d, y + Math.cos(a) * d * 0.64, Math.random() * 9, Math.random() * 5)
      }
    }
    c.strokeStyle = '#55554c70'
    c.lineWidth = 1
    for (const x of [145, 811]) {
      c.beginPath()
      c.moveTo(x, 0)
      for (let j = 1; j < 15; j++) c.lineTo(x + j * 1.2 + Math.random() * 12, j * 6)
      c.stroke()
    }
  }),
)
const steel = matte(
  surface(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 45, 256)
    g.addColorStop(0, '#737e82')
    g.addColorStop(0.4, '#a4acac')
    g.addColorStop(1, '#70797b')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 256)
    for (let j = 0; j < 550; j++) {
      c.fillStyle = j % 2 ? '#e5f5fa45' : '#4e413e42'
      c.fillRect(Math.random() * 512, Math.random() * 256, Math.random() * 32, 1)
    }
    for (let j = 0; j < 130; j++) {
      c.fillStyle = j % 2 ? '#775746' : '#584942'
      c.fillRect(
        Math.random() * 512,
        j % 3 ? Math.random() * 5 : 251 + Math.random() * 5,
        Math.random() * 7,
        2,
      )
    }
  }),
)
export const oldTiles = matte(tiles('#b5b8b2', 10, 14, '#747972', 36))
const print = new T.TextureLoader().load(import.meta.env.BASE_URL + 'calligraphy.png')
print.colorSpace = T.SRGBColorSpace
print.anisotropy = 8
const landscape = light(glass(true))

export function office(b: Build) {
  const box = b.block.bind(b)
  box(3.5, 1.78, 7.265, 6.96, 3.56, 0.07, worn)
  for (const s of [0.1, 6.9]) {
    box(s, 1.78, 4.97, 0.054, 3.56, 4.76, worn)
    box(s, 0.094, 4.97, 0.09, 0.16, 4.75, iron)
  }
  box(3.5, 0.093, 7.2, 6.9, 0.16, 0.07, iron)
  for (const s of [1.28, 5.72]) {
    box(s, 1.98, 7.206, 1.68, 1.98, 0.073, iron)
    box(s, 1.98, 7.16, 1.59, 1.89, 0.03, landscape)
    box(s, 0.94, 7.14, 1.77, 0.12, 0.16, steel)
    for (const j of [-1, 0, 1]) box(s + 0.4 * j, 1.96, 7.13, 0.022, 1.92, 0.02, iron)
    box(s, 2.95, 7.11, 1.78, 0.09, 0.05, iron)
    for (let j = 0; j < 6; j++) box(s, 2.88 - 0.064 * j, 7.1, 1.67, 0.041, 0.022, '#afb1a6')
  }
  // Preserve the supplied vertical print at its original aspect ratio.
  const x = 3.5,
    h = 2.15,
    w = (h * 362) / 755 / scale
  box(x, 1.99, 7.186, w + 0.136, h + 0.34, 0.061, '#3a3028')
  box(x, 1.99, 7.149, w + 0.098, h + 0.26, 0.02, '#bbb59d')
  picture(b, x, 1.99, 7.131, w, h, light(print))
  const label = surface(640, 92, (c) => {
    c.fillStyle = '#3d403e'
    c.fillRect(0, 0, 640, 92)
    c.fillStyle = '#eee9d7'
    c.font = 'bold 51px "Microsoft YaHei"'
    c.textAlign = 'center'
    c.fillText('斯是陋室，为吾德馨', 320, 65)
  })
  picture(b, x, 0.55, 7.18, 0.76, 0.23, light(label))
  for (const s of [1.85, 5.15]) {
    box(s, 3.42, 4.9, 1, 0.12, 0.166, iron)
    for (const k of [-1, 1]) box(s, 3.346, 4.9 + k * 0.036, 0.94, 0.043, 0.027, '#e7f6ff', true)
  }
}
export function metalDesk(b: Build, s: number, t: number, w: number) {
  const box = b.block.bind(b)
  box(s, 0.758, t, w, 0.082, 0.525, steel)
  box(s, 0.713, t, w, 0.026, 0.521, iron)
  box(s, 0.49, t - 0.17, w - 0.17, 0.4, 0.048, steel)
  for (const j of [-1, 1]) {
    for (const k of [-1, 1]) {
      box(s + j * 0.55, 0.37, t + k * 0.2, 0.043, 0.71, 0.041, iron)
      box(s + j * 0.55, 0.057, t + k * 0.2, 0.054, 0.07, 0.05, '#332e25')
    }
    box(s + j * 0.55, 0.18, t, 0.043, 0.065, 0.412, iron)
  }
  box(s + 0.385, 0.42, t, 0.315, 0.59, 0.4, iron)
  for (let i = 0; i < 3; i++) {
    box(s + 0.385, 0.228 + 0.19 * i, t - 0.208, 0.291, 0.161, 0.045, steel)
    box(s + 0.385, 0.255 + 0.19 * i, t - 0.24, 0.112, 0.028, 0.03, '#363c3c')
  }
  // Paper stack, enamel mug and a single old chair.
  for (let i = 0; i < 8; i++)
    box(s + 0.36, 0.812 + i * 0.012, t + 0.04, 0.208, 0.011, 0.16, i % 3 ? '#dbd8c2' : '#a69d82')
  box(s + 0.14, 0.88, t - 0.06, 0.06, 0.16, 0.06, '#e5dfca')
  box(s + 0.14, 0.967, t - 0.06, 0.062, 0.017, 0.063, '#334766')
  box(s, 0.46, t + 0.322, 0.276, 0.08, 0.22, '#66675b')
  box(s, 0.79, t + 0.425, 0.27, 0.31, 0.034, steel)
  for (const j of [-1, 1]) {
    box(s + j * 0.112, 0.45, t + 0.423, 0.02, 0.85, 0.021, iron)
    box(s + j * 0.112, 0.25, t + 0.235, 0.02, 0.46, 0.021, iron)
  }
}

export const marble = matte(
  surface(1024, 768, (c) => {
    c.fillStyle = '#162626'
    c.fillRect(0, 0, 1024, 768)
    for (let y = 0; y < 768; y += 96)
      for (let x = 0; x < 1024; x += 96) {
        c.strokeStyle = '#a3845955'
        c.strokeRect(x, y, 96, 96)
        c.fillStyle = 'rgba(180,192,183,' + Math.random() * 0.07 + ')'
        c.fillRect(x, y, 96, 96)
      }
    for (let i = 0; i < 94; i++) {
      let x = Math.random() * 1024,
        y = Math.random() * 768
      c.strokeStyle = '#dbd7be28'
      c.beginPath()
      c.moveTo(x, y)
      for (let n = 0; n < 17; n++) {
        x += Math.random() * 6 - 1
        y += Math.random() * 10 - 4
        c.lineTo(x, y)
      }
      c.stroke()
    }
  }),
)
const rug = matte(
  surface(1024, 512, (c) => {
    c.fillStyle = '#651a22'
    c.fillRect(0, 0, 1024, 512)
    for (const k of [5, 10, 32, 39, 49]) {
      c.lineWidth = k === 32 ? 5 : 2
      c.strokeStyle = '#d1a45d'
      c.strokeRect(k, k, 1024 - 2 * k, 512 - 2 * k)
    }
    for (let y = 21; y < 510; y += 30)
      for (let x = 21; x < 1010; x += 30) {
        c.fillStyle = x === 21 || x > 995 || y === 21 || y > 490 ? '#e2bb75' : '#973b3d'
        c.save()
        c.translate(x, y)
        c.rotate(0.785)
        c.fillRect(-4, -4, 8, 8)
        c.restore()
      }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = '#e9ca8125'
      c.fillRect(Math.random() * 1024, Math.random() * 512, 2, 1)
    }
  }),
)
const panels = matte(
  surface(320, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#44271d')
    g.addColorStop(0.2, '#854928')
    g.addColorStop(0.75, '#45241a')
    g.addColorStop(1, '#1a100e')
    c.fillStyle = g
    c.fillRect(0, 0, 320, 384)
    for (let i = 0; i < 880; i++) {
      c.fillStyle = i % 2 ? '#ffbd7720' : '#2c150e42'
      c.fillRect(Math.random() * 320, Math.random() * 384, 1, Math.random() * 145)
    }
    for (const a of [9, 16, 26]) {
      c.strokeStyle = a === 16 ? '#d7a856' : '#271711'
      c.lineWidth = 3
      c.strokeRect(a, a, 320 - 2 * a, 384 - 2 * a)
    }
    c.fillStyle = '#0e2928'
    c.fillRect(32, 32, 256, 320)
    c.strokeStyle = '#997747'
    c.lineWidth = 1.5
    for (let k = 0; k < 8; k++) {
      c.beginPath()
      c.moveTo(52 + k * 12, 320)
      c.lineTo(52 + k * 12, 158)
      c.lineTo(160, 54 + k * 14)
      c.lineTo(268 - k * 12, 158)
      c.lineTo(268 - k * 12, 320)
      c.stroke()
    }
  }),
)
const halo = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  map: surface(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffbf668c')
    g.addColorStop(0.33, '#ffb05536')
    g.addColorStop(1, '#ff900000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }),
})
function ring(
  b: Build,
  s: number,
  y: number,
  t: number,
  r: number,
  tube: number,
  color: string,
  horizontal = false,
) {
  const m = new T.Mesh(new T.TorusGeometry(r, tube, 8, 64), new T.MeshBasicMaterial({ color }))
  m.position.set(b.sign * s, y, t)
  m.scale.set(1 / scale, horizontal ? 1 / scale : 1, horizontal ? 1 : 1 / scale)
  if (horizontal) m.rotation.x = Math.PI / 2
  b.group.add(m)
}
export function treasury(b: Build) {
  const box = b.block.bind(b)
  box(3.5, 0.036, 4.54, 5.57, 0.012, 2.66, rug)
  for (const t of [2.73, 7.23]) {
    for (let i = 0; i < 7; i++) box(0.5 + i, 1.76, t, 0.998, 3.5, 0.073, panels)
    const d = t < 4 ? 1 : -1
    for (const y of [0.16, 0.84, 3.18, 3.38]) {
      box(3.5, y, t + d * 0.065, 6.94, 0.105, 0.09, walnut)
      box(3.5, y + 0.057, t + d * 0.113, 6.94, 0.028, 0.021, gold)
    }
    for (const s of [1, 2, 5, 6]) {
      box(s, 1.89, t + d * 0.092, 0.11, 1.47, 0.11, gold)
      box(s, 2.05, t + d * 0.166, 0.075, 0.86, 0.085, '#ffe5a0', true)
      for (const j of [-1, 1]) box(s, 2.05 + 0.44 * j, t + d * 0.166, 0.121, 0.057, 0.12, gold)
      picture(b, s, 2.05, t + d * 0.24, 0.93, 2.48, halo, d === 1 ? 0 : Math.PI)
    }
  }
  for (const s of [0.155, 6.845]) {
    for (let i = 0; i < 5; i++) box(s, 1.76, 3.12 + i * 0.93, 0.06, 3.5, 0.93, panels)
    for (const y of [0.15, 0.84, 3.18, 3.38]) box(s, y, 4.97, 0.13, 0.068, 4.6, gold)
  }
  for (let i = 0; i < 5; i++) {
    const s = 1 + i * 1.25
    box(s, 3.48, 4.5, 0.023, 0.036, 3.02, '#70512e')
  }
  for (const z of [3.47, 4.43, 5.39]) box(3.5, 3.48, z, 5.4, 0.036, 0.023, '#70512e')
  box(3.5, 3.34, 4.43, 0.055, 0.34, 0.055, gold)
  // Tiered circular chandelier and inset ceiling lights.
  for (const z of [3.18, 5.8]) {
    box(3.53, 3.38, z, 5.55, 0.085, 0.11, walnut)
    box(3.53, 3.328, z, 5.44, 0.035, 0.041, bright, true)
  }
  for (const s of [1.04, 5.96]) box(s, 3.36, 4.48, 0.064, 0.067, 2.6, gold)
  for (const [r, y] of [
    [1.02, 3.19],
    [0.73, 2.96],
    [0.44, 2.75],
  ]) {
    ring(b, 3.5, y, 4.43, r, 0.044, gold, true)
    ring(b, 3.5, y - 0.18, 4.43, r, 0.019, bright, true)
    for (let i = 0; i < 32; i++) {
      const a = (Math.PI * i) / 16
      box(
        3.5 + (r * Math.cos(a)) / scale,
        y - 0.087,
        4.43 + (r * Math.sin(a)) / scale,
        0.032,
        0.187,
        0.032,
        i % 2 ? '#fff3d8' : bright,
        true,
      )
    }
  }
  // Machined vault wheel on the far wall.
  box(3.5, 1.75, 2.812, 1.78, 3.25, 0.104, ink)
  for (const [r, thickness, col] of [
    [1.47, 0.054, gold],
    [1.34, 0.025, bright],
    [1.05, 0.11, iron],
    [0.88, 0.037, gold],
    [0.48, 0.056, gold],
    [0.19, 0.08, bright],
  ] as const)
    ring(b, 3.5, 1.76, 2.92, r, thickness, col)
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * i) / 12
    box(3.5 + (1.21 * Math.cos(a)) / scale, 1.76 + 1.21 * Math.sin(a), 2.92, 0.035, 0.069, 0.052, gold)
  }
  for (const j of [-1, 1]) {
    box(3.5 + 0.164 * j, 1.76, 2.94, 0.34, 0.08, 0.067, gold)
    box(3.5, 1.76 + j * 0.34, 2.94, 0.045, 0.67, 0.067, gold)
  }
  // A low line of deposit drawers beneath the wheel.
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      const x = (i ? 4.56 : 1.32) + j * 0.37
      for (let k = 0; k < 6; k++) {
        box(x, 0.32 + k * 0.344, 2.925, 0.355, 0.316, 0.22, walnut)
        box(x, 0.32 + k * 0.344, 3.04, 0.318, 0.268, 0.02, '#84623a')
        box(x, 0.32 + k * 0.344, 3.06, 0.109, 0.046, 0.022, bright)
      }
    }
}
export function plinth(b: Build, s: number, t: number, ornament = false) {
  const box = b.block.bind(b)
  box(s, 0.51, t, 0.57, 0.97, 0.57, ink)
  for (const y of [0.11, 0.18, 0.85, 0.94]) box(s, y, t, 0.61, 0.052, 0.61, gold)
  box(s, 0.993, t, 0.64, 0.063, 0.64, walnut)
  if (ornament) {
    box(s, 1.065, t, 0.37, 0.08, 0.37, ink)
    for (let j = -2; j <= 2; j++) {
      const h = 0.68 - 0.09 * Math.abs(j)
      box(s + j * 0.055, 1.1 + h / 2, t, 0.035, h, 0.13, gold)
    }
  } else box(s, 1.03, t, 0.51, 0.02, 0.51, '#f8b958', true)
  for (const k of [-1, 1]) {
    box(s + k * 0.274, 0.517, t, 0.031, 0.63, 0.591, gold)
    box(s + k * 0.292, 0.517, t, 0.022, 0.58, 0.5, ink)
    box(s, 0.52, t + 0.292 * k, 0.26, 0.094, 0.012, gold)
  }
}

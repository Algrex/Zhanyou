import './style.css'
import { SecretSoundtrack } from './soundtrack'
import * as T from 'three'
import { build } from './world'
import { icon, defs } from './art'
import { byId } from './items'
import { Raid, rules, flip, sell, worth, readSave } from './game'
import {
  scale,
  height,
  hatch,
  local,
  secretId,
  atExit,
  angle,
  boxes,
  elevation,
  exit,
  inDoor,
  roomAt,
  location,
  move,
  rooms,
  spawn,
  world,
  type Wing,
} from './layout'
import {
  puzzle,
  btn,
  detail,
  help,
  inventory,
  lift,
  lobby,
  mapPanel,
  modal,
  money,
  price,
  result,
  time,
  warehouse,
} from './ui'

const el = (id: string) => document.getElementById(id)!
const home = el('home'),
  hud = el('hud'),
  layer = el('layer'),
  toast = el('toast')
const canvas = el('game') as HTMLCanvasElement
document.body.insertAdjacentHTML('afterbegin', defs)
hud.innerHTML =
  '<div id="zone"></div><div id="timer"></div><div id="pack"></div><div id="reticle"></div><div id="aim"></div><div id="guide"><kbd>Shift</kbd>奔跑 <kbd>F</kbd>互动 <kbd>Tab</kbd>背包 <kbd>M</kbd>地图 <kbd>Esc</kbd>菜单</div><div id="beacon"></div>'
const saveKey = 'zhanyou.storage.v1'
function load() {
  try {
    return readSave(localStorage.getItem(saveKey))
  } catch {
    return readSave(null)
  }
}
let save = load(),
  raid: Raid | null = null
let notice = 0,
  frame = 0
function tell(text: string) {
  toast.hidden = false
  toast.textContent = text
  clearTimeout(notice)
  notice = window.setTimeout(() => (toast.hidden = true), 2100)
}
function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save))
  } catch {
    tell('浏览器无法存档，进度仅在当前页面保留')
  }
}
let renderer: T.WebGLRenderer, level: ReturnType<typeof build>
const camera = new T.PerspectiveCamera(72, 1, 0.046, 510),
  scene = new T.Scene()
let yaw = 0,
  pitch = 0.13,
  p = spawn(),
  sensitivity = 1,
  sound = true
const soundtrack = new SecretSoundtrack()
let liftY = 4 * height
let ride: {
  down: boolean
  elapsed: number
  x: number
  z: number
  yaw: number
  pitch: number
  lookX: number
  lookY: number
} | null = null
let audio: AudioContext | undefined
function tone(freq = 430, duration = 0.08) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.065, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + duration)
}
function resize() {
  if (!renderer) return
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
function setup() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  resize()
  level = build(scene)
}
const keys = new Set<string>()
let panel = '',
  openedBox = '',
  liftWing: Wing = 1,
  previous = 0,
  drag = false,
  finished = false
let focus: ReturnType<typeof build>['targets'][number] | undefined
const active = () => raid?.status === 'playing'
let playingWithLock = false
function lock() {
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {
      // Drag-to-look remains available if pointer lock is unavailable.
    }
  }
}
function panelContent(content: string) {
  layer.innerHTML = content + (active() && rules.timed ? '<span id="countdown"></span>' : '')
}
function show(name: string, content: string) {
  keys.clear()
  drag = false
  panel = name
  panelContent(content)
  layer.hidden = false
  playingWithLock = false
  if (document.pointerLockElement) document.exitPointerLock()
}
function close() {
  if (panel === 'sale' || panel === 'sellAll') {
    action('stock')
    return
  }
  if (panel === 'info') {
    action('catalog')
    return
  }
  if (panel === 'reset') {
    action('settings')
    return
  }
  if (panel === 'giveup') {
    pause()
    return
  }
  if (panel === 'result') return
  panel = ''
  openedBox = ''
  layer.hidden = true
  layer.innerHTML = ''
  if (active()) lock()
}
function menu() {
  soundtrack.stop()
  cancelAnimationFrame(frame)
  raid = null
  panel = ''
  layer.hidden = true
  layer.innerHTML = ''
  hud.hidden = true
  home.hidden = false
  home.innerHTML = lobby(save)
  toast.hidden = true
}
function start() {
  if (active()) return
  try {
    if (!level) setup()
  } catch (e) {
    console.error(e)
    tell('无法启动 3D 场景，请检查浏览器 WebGL 2 支持')
    return
  }
  for (const r of rooms) r.open = false
  cancelAnimationFrame(frame)
  soundtrack.stop()
  ride = null
  liftY = 4 * height
  raid = new Raid(save, boxes)
  level.populate(raid.loose)
  el('timer').hidden = !rules.timed
  p = spawn()
  yaw = 0
  pitch = 0.13
  keys.clear()
  finished = false
  focus = undefined
  home.hidden = true
  hud.hidden = false
  panel = ''
  close()
  toast.hidden = true
  render(0)
  previous = performance.now()
  frame = requestAnimationFrame(loop)
}
function pause() {
  if (!active()) return
  show(
    'pause',
    modal(
      '行动菜单',
      'IN RAID',
      '<p>回到庭院绿色标记处停留 3 秒即可撤离。</p>' +
        btn('close', '继续行动', 'primary') +
        btn('map', '楼层地图', 'secondary') +
        btn('help', '操作指南', 'secondary') +
        btn('settings', '游戏设置', 'secondary') +
        btn('giveup', '放弃本局', 'secondary danger'),
    ),
  )
}
function end() {
  if (!raid || finished) return
  finished = true
  soundtrack.stop()
  ride = null
  if (raid.status === 'success') persist()
  hud.hidden = true
  toast.hidden = true
  tone(raid.status === 'success' ? 784 : 155, 0.4)
  show('result', result(raid))
}
function settings() {
  show(
    'settings',
    modal(
      '游戏设置',
      'SETTINGS',
      `<label class="row">鼠标灵敏度<input type="range" min=".3" max="2.5" value="${sensitivity}" step=".1" id="sensitivity"></label>
    <label class="row">语音与音乐<input type="range" id="volume" min="0" max="1" value="${soundtrack.level}" step=".05"></label>
    <label class="row">互动音效<input type="checkbox" id="sound" ${sound ? 'checked' : ''}></label>
    ${btn('fullscreen', '切换全屏', 'secondary')}${!active() ? btn('reset', '重置本地存档', 'secondary danger') : ''}${btn('close', '完成', 'primary')}`,
    ),
  )
  el('sensitivity').oninput = (e) => (sensitivity = Number((e.target as HTMLInputElement).value))
  el('volume').oninput = (e) => {
    soundtrack.level = Number((e.target as HTMLInputElement).value)
  }
  el('sound').onchange = (e) => (sound = (e.target as HTMLInputElement).checked)
}
function action(a: string) {
  const [op, arg] = a.split(':')
  switch (op) {
    case 'home':
      menu()
      break
    case 'start':
      start()
      break
    case 'close':
      close()
      break
    case 'fullscreen':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => tell('浏览器未允许全屏'))
      break
    case 'settings':
      settings()
      break
    case 'help':
      show('help', help())
      break
    case 'map':
      show('map', mapPanel(Number(arg) || (raid ? p.floor : 1), raid ? p : null, yaw))
      break
    case 'stock':
    case 'catalog':
      show(op, warehouse(save, op === 'catalog'))
      break
    case 'sale':
    case 'info':
      show(op, detail(arg, op === 'sale'))
      break
    case 'sellAll':
      show(
        op,
        modal(
          '全部出售',
          'SELL',
          '<p>确认出售所有仓库物品，获得 ' +
            money(worth(save.stock)) +
            ' 资金？</p>' +
            btn('sell', '确认出售', 'primary'),
        ),
      )
      break
    case 'sell': {
      const amount = sell(save, arg)
      persist()
      home.innerHTML = lobby(save)
      action('stock')
      tell('已出售　+' + money(amount))
      break
    }
    case 'reset':
      show(
        op,
        modal(
          '重置存档',
          'RESET',
          '<p>仓库和资金将全部清空，且无法撤销。</p>' +
            btn('delete', '确认清空', 'secondary danger') +
            btn('close', '取消', 'secondary'),
        ),
      )
      break
    case 'delete':
      save = readSave(null)
      persist()
      menu()
      tell('本地存档已重置')
      break
    case 'giveup':
      show(
        op,
        modal(
          '确认放弃本局？',
          'ABANDON',
          '<p>背包中的所有物资都会丢失。</p>' +
            btn('fail', '确认放弃', 'secondary danger') +
            btn('close', '取消', 'primary'),
        ),
      )
      break
    case 'fail':
      raid?.finish(false)
      end()
      break
    case 'floor': {
      p = { ...world(liftWing, 3.5, -1.27), floor: Number(arg), stairs: false }
      yaw = Math.PI + liftWing * angle(liftWing)
      pitch = 0
      close()
      tell(p.floor + 'F')
      tone(830, 0.22)
      break
    }
    case 'switch':
    case 'retry': {
      if (!raid || panel !== 'puzzle' || !raid.board) return
      raid.board = op === 'retry' ? raid.initial : flip(raid.board, Number(arg))
      if (!raid.board) {
        travel(true)
        return
      }
      panelContent(puzzle(raid.board))
      break
    }
    case 'drop':
    case 'take': {
      if (!raid || !active()) return
      if (op === 'drop') raid.bag.splice(Number(arg), 1)
      else if (!raid.take(openedBox, Number(arg))) {
        tell('背包空格不足，物品仍在原处')
        return
      } else tone(450 + byId.get(raid.bag.at(-1)!)!.rank * 130, 0.19)
      panelContent(inventory(raid, openedBox))
      break
    }
  }
}
document.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button')
  if (button?.dataset.act) {
    tone()
    action(button.dataset.act)
  } else if (e.target === canvas && active() && !panel) lock()
})
function travel(down: boolean) {
  if (ride || !raid || raid.board || p.floor !== (down ? 5 : 4)) return
  ride = { down, elapsed: 0, x: p.x, z: p.z, yaw, pitch, lookX: 0, lookY: 0 }
  keys.clear()
  focus = undefined
  if (panel) close()
  if (down) soundtrack.start()
  tone(125, 0.35)
}
const deck = world(1, hatch.s, hatch.t)
function advanceLift(dt: number) {
  if (!ride) return
  ride.elapsed += dt
  const board = T.MathUtils.smoothstep(ride.elapsed, 0, 0.7)
  const slide = T.MathUtils.smoothstep(ride.elapsed, 0.7, 4.7)
  p.x = T.MathUtils.lerp(ride.x, deck.x, board)
  p.z = T.MathUtils.lerp(ride.z, deck.z, board)
  // Turn towards the room as the player steps onto the platform, then allow free look.
  const turn = angle(1) - (ride.down ? 0.7 : 0.95) - ride.yaw
  yaw = ride.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * board + ride.lookX
  pitch = T.MathUtils.clamp(
    T.MathUtils.lerp(ride.pitch, -0.61, board) + (ride.down ? 0.54 : 0.42) * slide + ride.lookY,
    -1.45,
    1.45,
  )
  liftY = height * (ride.down ? 4 - slide : 3 + slide)
  if (slide === 1) {
    p.floor = ride.down ? 4 : 5
    keys.clear()
    ride = null
    tone(235, 0.14)
  }
}
function interact() {
  if (!raid || !focus || ride) return
  const { lift: wing, door, box, pickup, special } = focus
  if (special === 'return') {
    travel(false)
    return
  }
  if (special === 'puzzle') {
    if (raid.board) show('puzzle', puzzle(raid.board))
    else travel(true)
    return
  }
  if (pickup) {
    const id = raid.loose.get(pickup)
    if (!id) return
    if (!raid.pick(pickup)) {
      tell('背包空格不足')
      return
    }
    const item = byId.get(id)!
    tell('已拾取　' + item.name + '　+' + money(item.price))
    tone(500 + item.rank * 130, 0.22)
    focus = undefined
    return
  }
  if (wing) {
    liftWing = wing
    show('lift', lift(wing, p.floor))
  } else if (door) {
    if (!door.active) {
      tell('这间教研室未开放')
      return
    }
    if (door.open && inDoor(door, p)) {
      tell('请先离开门口')
      return
    }
    door.open = !door.open
    tone(door.open ? 290 : 210, 0.16)
  } else if (box) {
    openedBox = box
    show('inventory', inventory(raid, box))
    scanAt = performance.now()
    tone(260, 0.15)
  }
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const k = e.code
  if (k === 'Tab' && active()) e.preventDefault()
  if (e.repeat) return
  if (k === 'Escape') {
    if (panel) close()
    else if (active()) pause()
    return
  }
  if (k === 'KeyM' && (!panel || panel === 'map')) {
    if (panel) close()
    else action('map')
    return
  }
  if ((k === 'Tab' || k === 'KeyF') && panel === 'inventory') {
    close()
    return
  }
  if (panel) return
  if (!active()) {
    if (k === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) start()
    return
  }
  if (ride) return
  keys.add(k)
  if (k === 'KeyF') interact()
  if (k === 'Tab' && raid) show('inventory', inventory(raid))
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  if (active() && !panel) pause()
})
document.addEventListener('pointerlockchange', () => {
  // A fast close can arrive before the browser reports our own unlock.
  const locked = document.pointerLockElement === canvas
  const lost = playingWithLock && !locked
  playingWithLock = locked && active() && !panel
  if (locked && !playingWithLock) document.exitPointerLock()
  if (lost && active() && !panel) pause()
})
canvas.onmousedown = () => (drag = true)
document.addEventListener('mouseup', () => (drag = false))
document.addEventListener('mousemove', (e) => {
  if (panel || !active() || (!drag && document.pointerLockElement !== canvas)) return
  if (ride) {
    ride.lookX -= e.movementX * 0.002 * sensitivity
    ride.lookY -= e.movementY * 0.002 * sensitivity
    ride.lookY = T.MathUtils.clamp(ride.lookY, -1.26, 2.06)
    return
  }
  yaw -= e.movementX * 0.002 * sensitivity
  pitch = T.MathUtils.clamp(pitch - e.movementY * 0.002 * sensitivity, -1.45, 1.45)
})
const dir = new T.Vector3(),
  delta = new T.Vector3()
let scanAt = 0
function aim() {
  focus = undefined
  if (p.stairs || ride) return
  camera.getWorldDirection(dir)
  let best = 0.91
  const current = roomAt(p)
  const pos = local(1, p)
  for (const a of level.targets) {
    if (a.floor !== p.floor) continue
    if (
      a.special &&
      current === a.owner &&
      !raid?.board &&
      Math.max(Math.abs(pos.s - hatch.s), Math.abs(pos.t - hatch.t)) <= hatch.half
    ) {
      focus = a
      return
    }
    if (a.owner && current !== a.owner) continue
    if (a.pickup && !raid?.loose.has(a.pickup)) continue
    if (current?.id === secretId && !a.owner) continue
    if (a.lift && current) continue
    delta.subVectors(a.p, camera.position)
    const dist = delta.length()
    if (dist > (a.special === 'puzzle' ? 1.68 : rules.reach)) continue
    const dot = delta.normalize().dot(dir)
    const tolerance =
      a.special === 'puzzle' ? 0.32 : a.pickup ? 0.44 : a.box ? 0.75 : a.door || a.lift ? 0.98 : 0.76
    if (dot < 0.3 || Math.sqrt(Math.max(0, 1 - dot * dot)) * dist > tolerance) continue
    const score = (1 - dot) * dist + dist * 0.033
    if (score < best) {
      focus = a
      best = score
    }
  }
}
function updateHUD() {
  if (!raid) return
  const put = (id: string, str: string) => {
    const node = el(id)
    if (node.dataset.value !== str) {
      node.dataset.value = str
      node.innerHTML = str
    }
  }
  put('zone', ride ? (ride.down ? '5F　↓　4F' : '4F　↑　5F') : '<b>' + p.floor + 'F</b>' + location(p))
  if (rules.timed) put('timer', icon('clock') + time(raid.time))
  if (panel && el('countdown')) put('countdown', icon('clock') + time(raid.time))
  el('timer').style.color = raid.time <= 60 ? '#ff865d' : ''
  put('pack', icon('bag') + raid.space + ' / ' + rules.capacity + '<i></i>' + price(worth(raid.bag)))
  const dx = exit.x - p.x,
    dz = exit.z - p.z
  const deg = Math.round(((yaw + Math.atan2(dx, -dz)) * 180) / Math.PI)
  put(
    'beacon',
    '<svg style="transform:rotate(' +
      deg +
      'deg)" viewBox="0 0 24 24"><path fill="currentColor" d="M12 1L22 22 12 17 2 22Z"/></svg> 1F 庭院撤离点　' +
      Math.round(Math.hypot(dx * scale, dz * scale, elevation(p))) +
      ' m',
  )
  let hint = ''
  if (raid.exit) {
    hint =
      '撤离中　' +
      (rules.extract - raid.exit).toFixed(1) +
      ' s<progress max="3" value="' +
      raid.exit +
      '"></progress>'
  } else if (focus) {
    const { box, door, label, pickup, special } = focus
    const id = pickup && raid.loose.get(pickup)
    const item = id && byId.get(id)
    const text = item
      ? '拾取　' + item.name + ' · ' + item.size + ' 格'
      : special === 'puzzle'
        ? raid.board
          ? '查看旧开关'
          : '下降'
        : special === 'return'
          ? '上升'
          : door
            ? (!door.active ? '已锁　' : door.open ? '关门　' : '开门　') + label
            : box
              ? '打开　' + label
              : '乘坐电梯'
    hint = '<span><kbd>F</kbd>　<b>' + text + '</b></span>'
  }
  put('aim', hint)
}
function render(dt: number) {
  if (!raid) return
  const key = (k: string) => Number(keys.has(k))
  if (ride) advanceLift(dt)
  else if (!panel) {
    const forward = key('KeyW') - key('KeyS'),
      side = key('KeyD') - key('KeyA')
    const speed =
      ((key('ShiftLeft') || key('ShiftRight') ? rules.sprint : rules.speed) * Math.min(dt, 0.1)) /
      Math.max(1, Math.hypot(forward, side)) /
      scale
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    move(p, (c * side - s * forward) * speed, (-c * forward - s * side) * speed)
  }
  camera.position.set(p.x * scale, (ride ? liftY : elevation(p)) + 1.63, p.z * scale)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  aim()
  raid.tick(dt, atExit(p))
  if (raid.status !== 'playing') {
    end()
    return
  }
  if (panel === 'inventory' && openedBox) {
    const now = performance.now()
    const item = raid.advance(openedBox, (now - scanAt) / 1000)
    scanAt = now
    if (item) {
      const rank = byId.get(item)!.rank
      tone(440 + rank * 155, 0.14 + rank * 0.04)
      panelContent(inventory(raid, openedBox))
    }
  }
  updateHUD()
  level.update(p, raid.loose, liftY, raid.board === 0)
  if (!panel || dt === 0) renderer.render(scene, camera)
}
function loop(now: number) {
  if (!active()) return
  const dt = Math.max(0, (now - previous) / 1000)
  previous = now
  render(dt)
  if (active()) frame = requestAnimationFrame(loop)
}
menu()

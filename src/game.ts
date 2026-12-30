import { drops, type Box } from './layout'
import { byId, roll, searchSeconds } from './items'
export const rules = {
  duration: 20 * 60,
  capacity: 40,
  columns: 8,
  timed: import.meta.env.VITE_TIMED !== 'false',
  extract: 3,
  speed: 5.2,
  sprint: 9.6,
  reach: 3.1,
}
export type Save = { cash: number; stock: string[] }
export function readSave(raw: string | null): Save {
  try {
    const x = JSON.parse(raw || 'null')
    if (x && Number.isSafeInteger(x.cash) && x.cash >= 0 && Array.isArray(x.stock))
      return { cash: x.cash, stock: x.stock.filter((id: string) => byId.has(id)) }
  } catch {}
  return { cash: 0, stock: [] }
}
export const worth = (ids: string[]) => ids.reduce((n, id) => n + byId.get(id)!.price, 0)
export function sell(save: Save, id?: string) {
  const index = id === undefined ? -1 : save.stock.indexOf(id)
  if (id !== undefined && index < 0) return 0
  const amount = worth(id === undefined ? save.stock.splice(0) : save.stock.splice(index, 1))
  save.cash += amount
  return amount
}
export const used = (bag: string[]) => bag.reduce((n, id) => n + byId.get(id)!.size, 0)
export function flip(board: number, i: number) {
  const x = i % 3,
    y = Math.floor(i / 3)
  for (let j = 0; j < 9; j++)
    if (Math.abs((j % 3) - x) + Math.abs(Math.floor(j / 3) - y) <= 1) board ^= 1 << j
  return board
}
export function scramble(random = Math.random) {
  // Start from all lights off, apply distinct legal moves. Replaying them solves the board.
  const keys = Array.from({ length: 9 }, (_, i) => i)
  let board = 0
  const n = 4 + Math.floor(random() * 3)
  for (let j = 0; j < n; j++) board = flip(board, keys.splice(Math.floor(random() * keys.length), 1)[0])
  return board || flip(0, 4)
}
type Scan = { next: number; elapsed: number }
type Source = Pick<Box, 'id' | 'pool'> & Partial<Box>
function contents(kind: number | undefined, pool: number, ownsDing: boolean, random: () => number) {
  // The nine-slot relic has its own cabinet; a collection never gains duplicate relics.
  if (kind === 7 && !ownsDing) return ['si']
  let min = 1,
    max = 3
  if (kind === 7) {
    min = 4
    max = 5
  } else if (kind === 0 || (kind === 8 && ownsDing)) min = 2
  else if (kind !== undefined && [2, 3, 4, 6, 8].includes(kind)) max = 2
  const count = min + Math.floor(random() * (max - min + 1))
  return Array.from({ length: count }, () => roll(pool, random))
}
export class Raid {
  bag: string[] = []
  boxes = new Map<string, string[]>()
  scans = new Map<string, Scan>()
  loose = new Map<string, string>()
  time: number
  duration = 0
  exit = 0
  status: 'playing' | 'success' | 'failed' = 'playing'
  board: number
  initial: number
  constructor(
    public save: Save,
    containers: Source[],
    random = Math.random,
    timed = rules.timed,
  ) {
    this.time = timed ? rules.duration : Infinity
    this.board = this.initial = scramble(random)
    const ownsDing = save.stock.includes('si')
    for (const { id, pool, kind, room } of containers) {
      const list = contents(kind, pool, ownsDing, random)
      if (kind === 0 && room?.name === '辅导员办公室') {
        const n = random()
        if (n < 0.63) list[1] = (n < 0.05 ? 'approved' : 'leave') + room.floor
      }
      this.boxes.set(id, list)
      this.scans.set(id, { next: 0, elapsed: 0 })
    }
    for (const drop of drops) {
      if (random() >= drop.chance) continue
      const pick =
        drop.item === 'top'
          ? ['ram', 'drive', 'usb']
          : drop.item === 'desk'
            ? ['coffee', 'book', 'drive']
            : drop.item === 'shelf'
              ? ['ram', 'drive', 'usb', 'coffee', 'book']
              : [drop.item]
      this.loose.set(drop.id, pick[Math.floor(random() * pick.length)])
    }
  }
  get space() {
    return used(this.bag)
  }
  advance(id: string, dt: number) {
    const list = this.boxes.get(id),
      state = this.scans.get(id)
    if (!list || !state || this.status !== 'playing' || state.next >= list.length) return
    state.elapsed += dt
    let last: string | undefined
    while (state.next < list.length) {
      const item = list[state.next],
        delay = searchSeconds[byId.get(item)!.rank]
      if (state.elapsed + 1e-8 < delay) break
      state.elapsed = Math.max(0, state.elapsed - delay)
      last = item
      state.next++
    }
    return last
  }
  private pack(item: string) {
    if (this.status !== 'playing' || !item || this.space + byId.get(item)!.size > rules.capacity) return false
    this.bag.push(item)
    return true
  }
  pick(id: string) {
    const item = this.loose.get(id)
    if (!item || !this.pack(item)) return false
    this.loose.delete(id)
    return true
  }
  take(box: string, index: number) {
    const list = this.boxes.get(box)
    if (!list || index >= this.scans.get(box)!.next || !this.pack(list[index])) return false
    list[index] = ''
    return true
  }
  finish(ok: boolean) {
    if (this.status !== 'playing') return
    if (ok && this.time > 0 && this.exit >= rules.extract) {
      this.status = 'success'
      this.save.stock.push(...this.bag)
    } else {
      this.status = 'failed'
      this.bag = []
    }
  }
  tick(dt: number, inExit: boolean) {
    if (this.status !== 'playing') return
    this.duration += dt
    this.time = Math.max(0, this.time - dt)
    this.exit = inExit ? this.exit + dt : 0
    if (!this.time || this.exit >= rules.extract) this.finish(this.time > 0)
  }
}

import { art, icon, logo } from './art'
import { byId, colors, ranks, items, sources, searchSeconds } from './items'
import { rules, worth, type Save, type Raid } from './game'
import { boxes, world, wings, angle, floorRooms, exit, type Player, type Wing } from './layout'
export const money = (n: number) => n.toLocaleString('en-US')
export const time = (seconds: number) =>
  [Math.floor(Math.ceil(seconds) / 60), Math.ceil(seconds) % 60].map((t) => ('0' + t).slice(-2)).join(':')
export function btn(action: string, label: string, cls = '', title = '') {
  return `<button data-act="${action}" class="${cls}" ${title ? 'title="' + title + '" aria-label="' + title + '"' : ''}>${label}</button>`
}
export const price = (n: number) => `<span class="price">${icon('coin')}${money(n)}</span>`
export function lobby(save: Save) {
  return `<div class="shade"></div>
  <header>
    <div class="brand">${logo}<div>湛油大学<small>ZHANYOU UNIVERSITY</small></div></div>
    <nav>${btn('home', icon('compass') + '行动大厅', 'active')}${btn('stock', icon('crate') + '个人仓库')}${btn('catalog', icon('book') + '物资图鉴')}</nav>
    <div class="tools">${price(save.cash)}<i></i>${btn('fullscreen', icon('full'), '', '切换全屏')}${btn('settings', icon('settings'), '', '游戏设置')}</div>
  </header>
  <section class="hero">
    <div class="eyebrow"><b></b>CAMPUS EXTRACTION</div>
    <h1>湛油行动</h1>
    <div class="meta">${icon('pin')}计算机学科楼<i></i>${icon('user')}单人<i></i>${icon('clock')}${rules.timed ? time(rules.duration) : '不限时'}</div>
    <p>搜寻物资，装满背包，从庭院安全撤离。</p>
    <div class="actions">${btn('start', icon('arrow') + '开始行动<kbd>Enter ' + icon('enter') + '</kbd>', 'primary start')}${btn('map', icon('map'), 'mapBtn', '楼层地图 [M]')}</div>
  </section>
  <footer><div class="player"><span>${icon('user')}</span>湛油哥<small>● &nbsp;准备就绪</small></div>
    <div>${btn('help', icon('keys') + '操作指南')}${btn('map', icon('map') + '楼层地图')}<i></i><small>V 0.2.0</small></div>
  </footer>`
}
export function modal(title: string, code: string, content: string, cls = '', allow = true) {
  return `<section class="modal ${cls}"><div class="title"><h2>${title}</h2><small>${code}</small>${allow ? btn('close', icon('close'), 'x', '关闭 [Esc]') : ''}</div>${content}</section>`
}
function slot(id: string, action: string, count = 0, delay = -1) {
  const item = byId.get(id)!
  const detail = `${ranks[item.rank]} · ${item.kind} · ${item.size} 格 · ${money(item.price)}\n${item.note}`
  return `<button class="item ${delay >= 0 ? 'reveal' : ''}" data-act="${action}" style="--rank:${colors[item.rank]};--delay:${delay}ms" title="${detail}" aria-label="${item.name}">${art(id)}${item.size > 1 ? '<span class="size">' + item.size + '格</span>' : ''}<b>${item.name}</b><small>${money(item.price)}</small>${count ? '<em>×' + count + '</em>' : ''}</button>`
}
function grid(ids: string[], capacity: number, action: string, delay = false) {
  return (
    '<div class="grid">' +
    Array.from({ length: capacity }, (_, i) =>
      ids[i] ? slot(ids[i], action + i, 0, delay ? i * 300 : -1) : '<div class="empty"></div>',
    ).join('') +
    '</div>'
  )
}
export function warehouse(save: Save, guide = false) {
  const count = new Map<string, number>()
  save.stock.forEach((id) => count.set(id, (count.get(id) || 0) + 1))
  const list = guide ? items : [...items].reverse().filter((it) => count.has(it.id))
  return modal(
    guide ? '物资图鉴' : '个人仓库',
    guide ? 'COLLECTION  /  ' + items.length : 'STORAGE  /  ' + save.stock.length,
    `<div class="line">${guide ? '点击物品查看详情' : '仓库估值 ' + money(worth(save.stock))}${price(save.cash)}</div>
  <div class="grid collection">${list.map((it) => slot(it.id, (guide ? 'info:' : 'sale:') + it.id, guide ? 0 : count.get(it.id))).join('')}</div>
  ${list.length ? '' : '<div class="blank">' + icon('crate') + '<h3>仓库还是空的</h3>成功撤离后，背包里的物品会存放在这里。</div>'}
  <div class="line">${guide ? ranks.map((r, i) => '<span style="color:' + colors[i] + '">◆ ' + r + '</span>').join('') : '点击物品可单件出售' + (list.length ? btn('sellAll', '全部出售', 'primary') : '')}</div>`,
    'wide',
  )
}
export function detail(id: string, sale: boolean) {
  const it = byId.get(id)!
  return modal(
    it.name,
    'ITEM',
    `<div class="detail" style="--rank:${colors[it.rank]}">${art(id)}<h3>${ranks[it.rank]} · ${it.kind} · ${it.size} 格</h3><p>${it.note}</p>${price(it.price)}</div>
    <div class="line">${btn('close', icon('back') + '返回', 'secondary')}${sale ? btn('sell:' + id, '出售一件', 'primary') : ''}</div>`,
  )
}
function backpack(ids: string[]) {
  // First-fit large objects first. If the remaining grid cannot fit a rectangle, capacity still counts by cells.
  const { capacity, columns } = rules
  const rows = capacity / columns
  const taken = new Set<number>()
  const sorted = ids.map((id, index) => ({ id, index, n: byId.get(id)!.size })).sort((a, b) => b.n - a.n)
  const parts: string[] = []
  for (const { id, index, n } of sorted) {
    const w = n === 9 ? 3 : n === 1 ? 1 : 2,
      h = n / w
    let placed = false
    for (let p = 0; p < capacity; p++) {
      if ((p % columns) + w > columns || Math.floor(p / columns) + h > rows) continue
      const cells = Array.from({ length: n }, (_, j) => p + Math.floor(j / w) * columns + (j % w))
      if (cells.some((c) => taken.has(c))) continue
      cells.forEach((c) => taken.add(c))
      parts.push(
        slot(id, 'drop:' + index).replace(
          'style="',
          'style="grid-area:' +
            (Math.floor(p / columns) + 1) +
            ' / ' +
            ((p % columns) + 1) +
            ' / span ' +
            h +
            ' / span ' +
            w +
            ';',
        ),
      )
      placed = true
      break
    }
    if (!placed) {
      for (let k = 0; k < n; k++) {
        const p = Array.from({ length: capacity }, (_, i) => i).find((i) => !taken.has(i))!
        taken.add(p)
        const piece =
          k === 0
            ? slot(id, 'drop:' + index)
            : '<div class="empty" title="' +
              byId.get(id)!.name +
              ' · 占用格" style="display:grid;place-items:center;color:' +
              colors[byId.get(id)!.rank] +
              '">▧</div>'
        parts.push(
          piece.replace(
            'style="',
            'style="grid-area:' + (Math.floor(p / columns) + 1) + ' / ' + ((p % columns) + 1) + ';',
          ),
        )
      }
    }
  }
  return (
    `<div class="grid packGrid" style="--columns:${columns};--rows:${rows}">` +
    parts.join('') +
    '<div class="empty"></div>'.repeat(capacity - taken.size) +
    '</div>'
  )
}
function masked(index: number, current: boolean, seconds: number) {
  const tiles = Array.from(
    { length: 81 },
    (_, i) =>
      '<i style="opacity:' + (0.08 + 0.34 * Math.abs(Math.sin((index + 11) * (i + 0.5) * 9))) + '"></i>',
  ).join('')
  return (
    '<div class="unknown ' +
    (current ? 'scanning' : '') +
    '" aria-label="' +
    (current ? '搜索中' : '未探索') +
    '"><div>' +
    tiles +
    '</div>' +
    (current ? icon('inspect') + '<span style="animation-duration:' + seconds + 's"></span>' : '') +
    '</div>'
  )
}
export function inventory(raid: Raid, box = '') {
  const contents = raid.boxes.get(box) || [],
    source = boxes.find((b) => b.id === box)
  const scan = raid.scans.get(box)
  let cells = ''
  if (scan) {
    for (const [i, id] of contents.entries()) {
      if (!id) cells += '<div class="empty"></div>'
      else if (i < scan.next) cells += slot(id, 'take:' + i)
      else cells += masked(i, i === scan.next, searchSeconds[byId.get(id)!.rank] - scan.elapsed)
    }
  }
  return modal(
    box ? '搜索物资' : '随身背包',
    'INVENTORY',
    `<div class="inventory">
  <div><div class="line"><strong>背包　${raid.space} / ${rules.capacity}</strong>${price(worth(raid.bag))}</div>
  ${backpack(raid.bag)}<p>点击背包物品丢弃，丢弃后无法恢复。</p></div>
  ${
    source && scan
      ? `<div><div class="line"><strong>${sources[source.kind]}</strong><small>${scan.next} / ${contents.length}</small></div><div class="grid">${cells}</div>
  <p>${scan.next < contents.length ? '正在逐格搜索，已揭晓物品可拾取' : contents.some(Boolean) ? '点击物品拾取' : '已搜空'}</p></div>`
      : ''
  }</div>
  <div class="line">${box ? '关闭后保留搜索进度' : ''}${btn('close', '继续行动　Tab', 'primary')}</div>`,
    box ? 'wide' : 'medium',
  )
}
export function puzzle(board: number) {
  return modal(
    '旧开关',
    '09 / CIRCUIT',
    `
  <div class="circuit">${Array.from({ length: 9 }, (_, i) => btn('switch:' + i, '<span></span>', board & (1 << i) ? 'lit' : '', '开关 ' + (i + 1) + (board & (1 << i) ? ' 亮' : ' 灭'))).join('')}</div>
  <div class="line">${btn('retry', '恢复初始状态', 'secondary')}${btn('close', '稍后再试', 'secondary')}</div>`,
  )
}
export function result(raid: Raid) {
  const ok = raid.status === 'success'
  return modal(
    ok ? '撤离成功' : '行动失败',
    ok ? 'EXTRACTED' : 'MISSING',
    `
    <div class="line">湛油哥　/　${time(raid.duration)}${price(worth(raid.bag))}</div>
    <p>${ok ? '带出 ' + raid.bag.length + ' 件物资，已转入个人仓库。' : raid.time ? '已主动结束行动，本局物资丢失。' : '行动超时，本局物资丢失。'}</p>
    ${raid.bag.length ? grid(raid.bag, raid.bag.length, 'result:') : ''}
    <div class="line">${btn('home', '返回大厅', 'secondary')}${btn('start', '再来一局', 'primary')}</div>`,
    'medium',
    false,
  )
}
export const controls = [
  ['W A S D', '移动'],
  ['鼠标', '观察方向'],
  ['Shift', '按住奔跑'],
  ['F', '开关门、拾取、开容器、乘电梯'],
  ['Tab', '背包 / 关闭搜索'],
  ['M', '楼层地图'],
  ['Esc', '释放鼠标 / 行动菜单'],
]
export function help() {
  return modal(
    '操作指南',
    'CONTROLS',
    controls.map(([k, t]) => `<div class="row"><kbd>${k}</kbd>${t}</div>`).join('') +
      `<p>对准散落物品按 F 直接拾取。打开容器后逐格搜索，品质越高耗时越长。带回物资时，在一楼庭院绿色撤离圈停留 3 秒。</p>${btn('close', '知道了', 'primary')}`,
  )
}
export function lift(_wing: Wing, floor: number) {
  return modal(
    '电梯',
    'ELEVATOR',
    [5, 4, 3, 2, 1]
      .map((f) => btn('floor:' + f, `<b>${f}F</b>`, 'floor number ' + (f === floor ? 'selected' : '')))
      .join(''),
  )
}
export function mapPanel(f: number, p: Player | null, yaw: number) {
  // Rotate the plan to put the Ding end at the top, like the reference.
  const mark = (x: number, z: number, label: string, color = '#ffbf55') =>
    `<g transform="translate(${x} ${z}) rotate(-90)"><text text-anchor="middle" y=".6" font-size="2" fill="${color}">${label}</text></g>`
  let plan = f < 4 ? '<rect x="-9" y="-2" width="18" height="10" fill="#45535c"/>' : ''
  if (f === 1 || f === 3)
    plan += '<rect x="2" y="7" width="3" height="14" fill="#829299"/>' + mark(8, 16, '楼梯', '#d0d8dd')
  if (f === 1) plan += '<circle cx="-9" cy="23" r="3" fill="#198668"/>' + mark(exit.x, exit.z, '撤', '#fff')
  for (const w of wings) {
    const len = w === 1 ? 53.8 : 32.2
    plan += `<g transform="translate(${-8 * w} 0) rotate(${(-angle(w) * w * 180) / Math.PI}) scale(${-w} 1)"><rect y="-7.4" width="${len}" height="14.8" fill="#43515b"/><path d="M0 0H${len}" stroke="#7b9097" stroke-width="3.6"/></g>`
    const liftPt = world(w, 3.5, -3)
    plan += mark(liftPt.x, liftPt.z, '梯', '#fff')
    for (const r of floorRooms[f].filter((r) => r.wing === w && r.id !== '4A')) {
      const q = world(w, r.s, 4.65 * r.side)
      plan +=
        `<g transform="translate(${q.x} ${q.z}) rotate(${(-angle(w) * w * 180) / Math.PI})"><rect x="${-r.size / 2 + 0.16}" y="-2.6" width="${r.size - 0.32}" height="5.2" fill="${r.active ? '#a6631f' : '#26333c'}"/></g>` +
        mark(q.x, q.z, r.id, r.active ? '#fff' : '#a9b5bd')
    }
  }
  if (p && p.floor === f)
    plan += `<g transform="translate(${p.x} ${p.z}) rotate(${(-yaw * 180) / Math.PI})"><circle r="1.9" fill="#071319"/><path d="M0 -2.8L1.6 1.5 0 1 -1.6 1.5Z" fill="#69faff"/></g>`
  return modal(
    '楼层地图',
    'FLOOR PLAN',
    `<div class="maplayout"><svg viewBox="-39 -64 54 105" class="plan"><g transform="rotate(90)">${plan}${mark(-48, 7, '实验区')}${mark(30, 7, '办公区')}</g></svg>
    <div><div class="tabs">${[1, 2, 3, 4, 5].map((i) => btn('map:' + i, i + 'F', f === i ? 'selected' : '')).join('')}</div>
    <h3>${['', '中央大厅 · 庭院撤离', '室内连廊', '露天平台 · 外楼梯', '两翼独立', '两翼独立'][f]}</h3>
    <p>实验区　${
      f === 5
        ? '5A 校长室'
        : f === 4
          ? '教研室未开放'
          : '实验机房 ' +
            floorRooms[f]
              .filter((r) => r.active && r.wing === 1)
              .map((r) => r.id)
              .join('、')
    }</p>
    <p>办公区　${f}19 辅导员办公室、${f}24 老师办公室${f === 5 ? '、5B 会客厅' : ''}</p>
    <p>两翼各有一部电梯。四、五楼换翼需先回到一至三楼。</p>
    <div class="legend">🟧 可进入　 ◼ 已锁<br><span>▲ 当前位置　</span><b>● 撤离点</b></div></div></div>`,
    'medium',
  )
}

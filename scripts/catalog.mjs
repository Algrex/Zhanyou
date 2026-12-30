import { writeFileSync } from 'node:fs'
import { items, ranks, sources, weights, colors } from '../src/items.ts'
const rows = [
  '# 湛油行动 · 物品手册',
  '',
  '共 ' + items.length + ' 件，按表中格数占用背包。背包共 40 格，同一容器每局只生成一次，撤离后可在个人仓库按标价出售。',
  '',
  '## 出货概率',
  '',
  '背包生成 2–3 件，其他容器生成 3–6 件。下表适用于常规物品。每件先按下表独立抽品质，再在同品质中等概率抽取，允许重复。',
  '',
  '| 来源 | ' + ranks.join(' | ') + ' |',
  '|---|---:|---:|---:|---:|---:|',
  ...sources.slice(0, 3).map((s, i) => '| ' + s + ' | ' + weights[i].join('% | ') + '% |'),
  '',
  '物资箱、桌上背包使用文件柜概率，服务器、讲台使用实验箱概率，暗室内的所有可搜容器使用保险箱概率。限定物品单独生成，不参与常规抽取。',
  '',
  '辅导员文件柜的第二格有 58% 概率为专业假条，10% 为盖章版。老师办公室的桌面有 26% 概率出现雷达，机房桌面有 66% 概率出现树莓派。后母戊鼎每局在三楼展台，司母戊鼎仅在仓库尚未收藏时出现在唯一的隐藏密码柜。',
]
ranks.forEach((r, i) => {
  rows.push(
    '',
    '## ' + r + ' · ' + ['灰', '蓝', '紫', '金', '红'][i] + '色 ' + colors[i],
    '',
    '| 物品 | ID | 类别 | 格数 | 来源 | 售价 | 描述 |',
    '|---|---|---|---:|---|---:|---|',
    ...items
      .filter((it) => it.rank === i)
      .map(
        (it) =>
          '| ' +
          [it.name, it.id, it.kind, it.size, it.origin, it.price.toLocaleString('en-US'), it.note].join(
            ' | ',
          ) +
          ' |',
      ),
  )
})
rows.push(
  '',
  '## 添加校园物品',
  '',
  '修改 src/items.ts 的 definitions，依次填写唯一英文 ID、名称、类别、品质（0–4）、售价和描述。在 src/art.ts 按 ID 补插图，然后执行 npm run catalog 重新生成本文档。保留旧 ID 以兼容仓库存档。请只使用虚构校名和人名。',
  '',
)
writeFileSync('docs/物品手册.md', rows.join('\n'))

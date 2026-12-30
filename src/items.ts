export const ranks = ['普通', '稀有', '史诗', '传说', '神话']
export const colors = ['#b0bdc6', '#5cbaff', '#bf88ff', '#ffbe48', '#ff5960']
export const sources = ['文件柜', '实验箱', '保险箱', '服务器', '讲台', '物资箱', '背包', '密码柜', '保管柜']
export const weights = [
  [54, 32, 11, 2.9, 0.1],
  [20, 39, 30, 10.3, 0.7],
  [0, 15, 48, 34.5, 2.5],
]

export const searchSeconds = [0.5, 0.69, 0.88, 1.06, 1.25]
export const majors = ['计科', '软件工程', '网络安全', '人工智能', '物联网']
const definitions: [string, string, string, number, number, string][] = [
  ['card', '临时上机卡', '证件', 0, 120, '还剩十五分钟机时。'],
  ['tape', '绝缘胶带', '耗材', 0, 160, '机房里最可靠的维修方案。'],
  ['coffee', '罐装咖啡', '补给', 0, 210, '凌晨四点的实验搭档。'],
  ['book', '实验记录本', '资料', 0, 260, '页脚画满了走迷宫的小人。'],
  ['mouse', '有线鼠标', '外设', 0, 320, '左键已经磨得发亮。'],
  ['usb', '金属闪存盘', '硬件', 1, 680, '写着“最终版”的第六个备份。'],
  ['ram', '服务器内存条', '硬件', 1, 920, '镀金触点还很新。'],
  ['key', '机柜钥匙', '工具', 1, 1140, '挂着一枚蓝色号码牌。'],
  ['drive', '移动硬盘', '硬件', 1, 1350, '贴纸上写着“不要格式化”。'],
  ['keyboard', '机械键盘', '外设', 1, 1580, '空格键的声音能穿过两间机房。'],
  ['chip', '工程样片', '芯片', 2, 3400, '封装上没有量产编号。'],
  ['lens', '工业镜头', '仪器', 2, 4200, '暗紫色增透膜完好无损。'],
  ['pad', '电子墨水板', '仪器', 2, 5600, '屏幕还停在最后一页推导。'],
  ['scope', '便携示波器', '仪器', 2, 6700, '能看见电流的心跳。'],
  ['board', '可编程开发板', '硬件', 2, 7900, '板载逻辑单元已全部解锁。'],
  ['medal', '金质竞赛奖章', '纪念品', 3, 16800, '背面刻着一个孤独的分号。'],
  ['gpu', '涡轮加速卡', '硬件', 3, 22400, '曾让整排工位同时跳闸。'],
  ['pen', '典藏钢笔', '纪念品', 3, 26800, '笔尖有细密的电路花纹。'],
  ['cube', '光学棱镜', '仪器', 3, 35800, '从不同角度能看见不同颜色。'],
  ['core', '零号运算核心', '芯片', 4, 88000, '第一台校级超算的心脏。'],
  ['seal', '赤玉校印', '典藏', 4, 126000, '印面是湛油大学最早的校徽。'],
  ['trophy', '不熄之火', '典藏', 4, 188888, '只在毕业季展出一晚的赤晶奖杯。'],
]
export type Item = {
  id: string
  name: string
  kind: string
  rank: number
  price: number
  note: string
  size: number
  origin: string
}
export const items: Item[] = definitions.map(([id, name, kind, rank, price, note]) => ({
  id,
  name,
  kind,
  rank,
  price,
  note,
  size: 1,
  origin: '常规掉落',
}))
function special(
  id: string,
  name: string,
  kind: string,
  rank: number,
  price: number,
  size: number,
  origin: string,
  note: string,
) {
  items.push({ id, name, kind, rank, price, size, origin, note })
}
special('hou', '后母戊鼎', '青铜器', 3, 52800, 4, '三楼露天通道', '薄雾里的青铜纹路，近看格外清晰。')
special('si', '司母戊鼎', '青铜器', 4, 520000, 9, '隐藏密码柜', '一件孤品。纹路深处有一枚微小的圆点。')
for (const [i, major] of majors.entries()) {
  const floor = i + 1
  special(
    'leave' + floor,
    major + '假条',
    '凭证',
    3,
    19800,
    2,
    floor + '19 辅导员办公室',
    '事由一栏写着“有事”。',
  )
  special(
    'approved' + floor,
    major + '盖章假条',
    '凭证',
    4,
    99800,
    2,
    floor + '19 辅导员办公室',
    '红章落下，今天的自由终于生效。',
  )
}
special('radar', '毫米波雷达', '仪器', 4, 158000, 4, '老师办公室', '可以检测到最后一排的微小动作。')
special('pi', '树莓派 4B', '硬件', 2, 8600, 1, '机房', '掌心大的绿色开发板，接口一个也没少。')
export const byId = new Map(items.map((i) => [i.id, i]))
export function roll(pool: number, random = Math.random) {
  let x = random() * 100
  const rank = weights[pool].findIndex((w) => (x -= w) < 0)
  const choices = items.filter((i) => i.origin === '常规掉落' && i.rank === (rank < 0 ? 4 : rank))
  return choices[Math.floor(random() * choices.length)].id
}

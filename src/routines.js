import { parseQuick, overlaps } from './agenda.js'
import { shift, valid } from './plan-model.js'

// A template stores editable lines. Relative offsets stay relative to the day
// picked on application, so the same study week can be used in another month.
export const routines = [
  [
    '早八准备',
    '早起 · 3 项',
    [
      '07:00 早餐与喝水 #生活 15分钟 !1',
      '07:20 整理书包 #生活 10分钟 !1',
      '07:35 回顾昨天笔记 #学习 15分钟 !2',
    ],
  ],
  [
    '考试倒计时',
    '跨 7 天 · 6 项',
    [
      '梳理考试范围 #备考 25分钟 !1',
      '+1 集中练习薄弱点 #备考 40分钟 x2 !1',
      '+2 整理典型题 #备考 40分钟 !2',
      '+4 09:00-11:00 限时模拟 #备考 40分钟 x3 !1',
      '+5 回看失分原因 #备考 35分钟 !1',
      '+6 带齐文具和证件 #备考 10分钟 !1',
    ],
  ],
  [
    '一节实验课',
    '课前到课后 · 4 项',
    [
      '查阅原理与步骤 #实验 25分钟',
      '+1 记录观察与数据 #实验 45分钟',
      '+1 整理原始材料 #实验 15分钟',
      '+2 完成实验报告 #实验 40分钟 x2',
    ],
  ],
  [
    '写作小组',
    '构思到复核 · 4 项',
    [
      '列提纲 #写作 20分钟',
      '写第一稿 #写作 40分钟 x2',
      '检查事实和引用 #写作 25分钟',
      '+1 校对并定稿 #写作 25分钟',
    ],
  ],
  [
    '深度工作日',
    '双时段 · 4 项',
    [
      '08:45-09:00 确定今天最重要的事 #工作 15分钟',
      '09:00-10:45 集中完成核心任务 #工作 45分钟 x2 !1',
      '14:00-14:35 集中处理消息 #工作 30分钟 !3',
      '17:30-17:45 写工作小结 #工作 15分钟',
    ],
  ],
  [
    '睡前半小时',
    '放松 · 3 项',
    [
      '22:00-22:10 收拾桌面 #生活 10分钟',
      '22:10-22:25 看几页书 #阅读 15分钟',
      '22:25-22:30 写下明天的第一件事 #生活 5分钟',
    ],
  ],
  [
    '周末充电',
    '周末两天 · 5 项',
    [
      '晒晒太阳 #生活 20分钟',
      '和朋友散步 #运动 40分钟',
      '做一道喜欢的菜 #生活 40分钟',
      '+1 兴趣时间 #创作 50分钟',
      '+1 准备下一周 #生活 15分钟',
    ],
  ],
  [
    '只做一点',
    '轻量启动 · 3 项',
    ['喝水，打开窗户 #生活 5分钟', '只整理眼前的桌面 #生活 5分钟', '做一件最小的事 #工作 10分钟 !1'],
  ],
  [
    '开会前后',
    '记录与跟进 · 4 项',
    [
      '列出要解决的问题 #工作 15分钟',
      '开会和记录 #工作 35分钟',
      '整理行动项 #工作 15分钟',
      '+1 跟进昨天的行动项 #工作 20分钟',
    ],
  ],
  [
    '一本书的旅程',
    '跨 5 天 · 4 项',
    [
      '浏览目录和序言 #阅读 20分钟',
      '+1 精读并摘录 #阅读 30分钟 x2',
      '+3 画出思维导图 #阅读 20分钟',
      '+4 写下印象最深的一点 #阅读 25分钟',
    ],
  ],
  [
    '独处散步',
    '户外 · 3 项',
    ['选一条熟悉的路线 #生活 5分钟', '轻松散步 #运动 30分钟', '记下今天看到的风景 #手记 10分钟'],
  ],
  [
    '每周回顾',
    '整理 · 3 项',
    ['盘点做完的事 #回顾 10分钟', '整理下周的日历 #回顾 20分钟', '想一件值得期待的事 #回顾 5分钟'],
  ],
].map(([title, story, steps]) => ({ title, story, steps }))

export function templateLines(text) {
  return text
    .split(/\r\n?|\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}
export function planLines(text, day, minutes, existing = []) {
  if (!valid(day)) throw Error('请选择有效的起始日')
  const result = [],
    dupes = [],
    collisions = []
  const entries = templateLines(text)
  const key = (t) => [t.undated ? '' : t.day, t.time, t.title].join('\n')
  const seen = new Set(existing.filter((t) => !t.trash && t.kind === 'task').map(key))
  for (let i = 0; i < entries.length; i++) {
    const line = entries[i],
      offset = line.match(/^\+(\d+)\s+/)
    const n = offset ? +offset[1] : 0
    if (n > 3660) throw Error('第 ' + (i + 1) + ' 行，天数偏移过大')
    const row = parseQuick(line.slice(offset?.[0].length || 0), shift(day, n), minutes)
    if (!row.title || !valid(row.day)) throw Error('请检查第 ' + (i + 1) + ' 行的日期和标题')
    if (seen.has(key(row))) {
      dupes.push(row)
      continue
    }
    seen.add(key(row))
    const hit = overlaps(row, existing).concat(overlaps({ ...row, id: -1 }, result))
    if (hit.length) collisions.push({ row, hit })
    result.push(row)
  }
  return { result, dupes, collisions }
}
export function templateFromRows(rows) {
  return rows
    .filter((t) => t.kind === 'task' && !t.trash && !t.undated)
    .map((t) =>
      [
        t.time + (t.end ? '-' + t.end : ''),
        t.title,
        t.tag && '#' + t.tag,
        t.minutes + '分钟',
        t.target > 1 && 'x' + t.target,
        '!' + (t.q + 1),
      ]
        .filter(Boolean)
        .join(' '),
    )
}

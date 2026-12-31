import clockThumb from '../../assets/models/clock.webp'
import alpsThumb from '../../assets/models/alps.webp'
import oceanThumb from '../../assets/models/ocean.webp'
import trainThumb from '../../assets/models/train.webp'
import glassThumb from '../../assets/models/glass.webp'
import { baseShadow, group } from '../graphics.js'
import { tau, damp, clamp } from '../common.js'
import { alps, train } from './alpine.js'
import { ocean } from './ocean.js'
import { hourglass } from './hourglass.js'
import { base } from './vessel.js'

export const exhibits = [
  { id: 'clock', thumb: clockThumb, name: '番茄钟', text: '左右拨动表盘，调整计时' },
  { id: 'alps', thumb: alpsThumb, name: '雪线缆车', text: '从山间小屋，坐到积雪的山顶', create: alps },
  { id: 'ocean', thumb: oceanThumb, name: '鲸鱼浅湾', text: '随小鲸鱼绕珊瑚礁游两圈', create: ocean },
  { id: 'train', thumb: trainThumb, name: '林间小火车', text: '穿过三圈山林，回到小站', create: train },
  { id: 'glass', thumb: glassThumb, name: '流金沙漏', text: '看细沙随着时间慢慢落下', create: hourglass },
]
export const display = (id) => exhibits.find((f) => f.id === id) || exhibits[0]
export function moment(timer) {
  if (timer.s.pending) return 1
  if (timer.forward) return timer.length ? (timer.remaining % timer.length) / timer.length : 0
  return clamp(timer.progress)
}
export function Travel(e, timer, design) {
  const glass = design.id === 'glass',
    pivot = group(e.root),
    root = group(pivot)
  const shadow = baseShadow(e.root, 2.42, -0.848, 0.45)
  shadow.visible = !e.fold
  const drop = base(root, e, glass ? 0.715 : 0.817, glass ? -0.846 : -0.716)
  const update = design.create(group(root))
  const settle = glass ? 0.14 : 0.164
  let grab,
    orient = 0,
    yaw = 0,
    omega = 0,
    tilt = settle,
    target = settle,
    kick = 0,
    elapsed = 0
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  function spin(dt) {
    if (grab) {
      yaw = damp(yaw, orient, 33, dt)
    } else {
      omega *= Math.exp(-4 * dt)
      orient += omega * dt
      yaw = damp(yaw, orient, 25, dt)
    }
    tilt = damp(tilt, target, 18, dt)
    pivot.rotation.set(tilt, yaw, 0, 'XYZ')
  }
  const obj = {
    span: 2.38,
    design: design.id,
    atmosphere: true,
    down(p) {
      if (grab) return
      grab = { id: p.id, x: orient, y: target }
      omega = 0
      kick = 1
      e.sound.buzz(1)
    },
    move(p) {
      if (grab?.id !== p.id) return
      orient = grab.x + (p.x - p.ox) * 1.72
      target = clamp(grab.y - (p.y - p.oy) * 0.54, -0.19, 0.61)
      omega = clamp(p.vx * 1.35, -5, 5)
    },
    up(p, cancel) {
      if (grab?.id !== p.id) return
      grab = null
      const rest = reduce.matches || e.prefs.gentle
      if (cancel || rest) omega = 0
      if (!cancel && Math.hypot(p.x - p.ox, p.y - p.oy) < 0.057) {
        e.sound.play('metal', 0, 0.25, 1.22)
        orient = Math.round(yaw / tau) * tau
        omega = rest ? 0 : 1.24
      }
      target = settle
      if (rest) yaw = orient
      e.draw(0.77)
    },
    tick(dt) {
      const f = moment(timer)
      const gentle = reduce.matches || e.prefs.gentle
      const flow = timer.running && !gentle
      this.fraction = f
      spin(dt)
      if (flow || (kick > 0.01 && !gentle)) elapsed += dt
      kick *= Math.exp(-2.73 * dt)
      drop(f)
      update(elapsed, f, kick, omega, timer.running && !gentle)
      if (
        kick > 0.01 ||
        Math.abs(omega) > 0.01 ||
        Math.abs(yaw - orient) > 0.002 ||
        Math.abs(target - tilt) > 0.002
      )
        e.draw(0.05)
      // The stage already refreshes on the one-second clock. Ask for interim
      // frames only while something is moving, and never from a sleeping tab.
      if (flow && e.renderer && !e.paused) e.draw(0.02)
    },
  }
  return obj
}

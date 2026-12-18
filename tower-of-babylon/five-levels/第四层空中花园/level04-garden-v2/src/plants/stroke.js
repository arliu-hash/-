import { limits } from '../../config/garden.js'
// 空间等距重采样，速度和停留直接用输入时间计算，避免依赖显示帧率。
export class Stroke {
  constructor(origin, now) {
    this.step = limits.step
    this.points = [origin.clone()]
    this.last = origin.clone()
    this.time = now
    this.still = now
    this.anchor = origin.clone()
    this.buds = []
    this.fast = new Set()
    this.length = 0
    this.held = false
  }
  push(position, now) {
    const p = position.clone(),
      root = this.points[0]
    p.y = Math.max(this.air ? 0 : root.y, p.y)
    const speed = this.last.distanceTo(p) / Math.max(0.008, now - this.time)
    this.time = now
    this.last.copy(p)
    if (p.distanceTo(this.anchor) > 0.055) {
      this.anchor.copy(p)
      this.still = now
      this.held = false
    }
    if (
      !this.held &&
      this.length >= limits.minLength &&
      now - this.still >= limits.hold &&
      this.buds.length < 3
    ) {
      this.held = true
      this.buds.push(this.points.length - 1)
    }
    let start = this.points.at(-1)
    while (start.distanceTo(p) >= this.step) {
      // 长笔画折半重采样，给最新位置留空间，保持停留标记和速度区间。
      if (this.points.length >= limits.points) {
        this.points = this.points.filter((_, i) => !(i % 2))
        this.buds = this.buds.map((i) => Math.floor(i / 2))
        this.fast = new Set(Array.from(this.fast, (i) => Math.floor(i / 2)))
        this.step *= 2
        start = this.points.at(-1)
        continue
      }
      const dir = p.clone().sub(start).normalize()
      if (this.points.length > 1) {
        const prev = start.clone().sub(this.points.at(-2)).normalize()
        dir.lerp(prev, 0.35).normalize()
      }
      start = start.clone().addScaledVector(dir, this.step)
      this.length += this.step
      this.points.push(start)
      if (speed > 1.25) this.fast.add(this.points.length - 1)
    }
  }
  get valid() {
    return this.length >= limits.minLength
  }
  analyze() {
    // 三维有向转角。相反方向相互抵消，不把左右摆动识别为螺旋。
    const pts = this.points,
      axis = pts[0].clone().set(0, 0, 0)
    let previous,
      turned = 0,
      loop = null
    for (let i = 2; i < pts.length; i += 2) {
      const d = pts[i]
        .clone()
        .sub(pts[i - 2])
        .normalize()
      if (previous) {
        const cross = previous.clone().cross(d)
        axis.add(cross.normalize().multiplyScalar(d.angleTo(previous)))
        turned += d.angleTo(previous)
      }
      previous = d
    }
    if (turned > 4.1) {
      for (let i = 0; i < pts.length - 14; i++) {
        if (pts.at(-1).distanceTo(pts[i]) < Math.min(0.19, (pts.length - 1 - i) * this.step * 0.17)) {
          loop = i
          break
        }
      }
    }
    return {
      loop,
      spiral: axis.length() > 3.4,
      wavy: turned > 2.4 && axis.length() <= 3.4,
      fast: this.fast.size >= 4,
    }
  }
}

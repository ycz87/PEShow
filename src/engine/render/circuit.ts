// 外电路：A 端 → 导线 → 电池 → 导线 → K 端；导线里的电子珠子，以及接触处电子在器件与导线之间的进出。
// 电池、珠串、一次进出的画法导出给 BJT 舞台的两回路外电路（bjtCircuit.ts）共用
import { Graphics, Text } from 'pixi.js'
import { hexToNum } from '../../design/tokens'
import type { ContactEvent } from '../physics/pnSim'
import type { StageCtx } from './stage'

/** 一次进出的动画时长（真实秒）：电子沿金属电极在接触点与导线之间走一趟 */
export const HOP_LIFE = 0.8
/** 同时画的进出动画上限；超出的只推进珠串，不画 */
export const HOP_MAX = 48
const BEAD_GAP = 24

/** 舞台的外电路：渲染器只通过这些成员使用它 */
export interface StageCircuit {
  readonly g: Graphics
  readonly texts: Text[]
  /** 从导线进入器件、还在电极上走的电子（编号）：仿真里它已经出现，等动画走到才显示 */
  readonly incoming: Set<number>
  capShift: number
  setFont(family: string, fill: number): void
  clear(): void
  onContact(e: ContactEvent): void
  update(dt: number, fdt: number): void
  draw(): void
}

/** 电池：长线为正极。plusLeft 时正极在左；a 为不透明度（不接通时淡）。返回正、负极的 x，用来放 +、− 号 */
export function drawBattery(g: Graphics, cx: number, y: number, gap: number, plusLeft: boolean, color: number, a: number) {
  const xl = cx - gap
  const xr = cx + gap
  const longX = plusLeft ? xl : xr
  const shortX = plusLeft ? xr : xl
  g.moveTo(longX, y - 13).lineTo(longX, y + 13).stroke({ width: 2.6, color, alpha: a })
  g.moveTo(shortX, y - 7).lineTo(shortX, y + 7).stroke({ width: 5, color, alpha: a })
  return { plusX: longX + (plusLeft ? -9 : 9), minusX: shortX + (plusLeft ? 9 : -9) }
}

/**
 * 沿一条折线画珠串：pts 为折线顶点，pos 为珠串的位移（单位：珠距，正值沿折线前进）。
 * skip(x, y) 为 true 的位置不画（电池两极之间）
 */
export function drawBeads(g: Graphics, pts: [number, number][], pos: number, color: number, skip?: (x: number, y: number) => boolean) {
  const segs: number[] = []
  let total = 0
  for (let k = 1; k < pts.length; k++) {
    const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
    segs.push(d)
    total += d
  }
  if (total < 1) return
  const at = (s: number): [number, number] => {
    for (let k = 0; k < segs.length; k++) {
      if (s <= segs[k] || k === segs.length - 1) {
        const f = segs[k] > 0 ? Math.min(1, s / segs[k]) : 0
        return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]
      }
      s -= segs[k]
    }
    return pts[pts.length - 1]
  }
  const n = Math.floor(total / BEAD_GAP)
  const off = (((pos * BEAD_GAP) % total) + total) % total
  for (let k = 0; k < n; k++) {
    const [x, y] = at((k * BEAD_GAP + off) % total)
    if (skip?.(x, y)) continue
    g.circle(x, y, 3.4).fill({ color, alpha: 0.9 })
  }
}

/**
 * 一次进出的动画：空穴（若有）画在接触点 (x0, y0)，电子沿"接触点 → 横走到 ex → 竖走到 y1（导线口）"移动。
 * t 为进度 0…1；out 为电子从器件流出到导线
 */
export function drawHopPath(g: Graphics, ctx: StageCtx, who: 0 | 1, out: boolean, t: number, x0: number, y0: number, ex: number, y1: number) {
  const c = ctx.c
  const R = Math.max(3.4, ctx.carrierR * 0.85)
  if (who === 1) {
    // out：价电子被抽走，原地闪出一个新空穴（圈向外扩开后淡去）；in：到达的空穴停在接触处，等电子落下时才缩小消失
    const r = out ? R * (1.3 + 1.2 * Math.min(1, t * 2)) : R * 1.15 * Math.min(1, Math.max(0, (1 - t) / 0.25))
    const a = out ? Math.max(0, 1 - t * 1.6) : 0.95
    if (r > 0.5 && a > 0) g.circle(x0, y0, r).stroke({ width: 2.2, color: c.h, alpha: a })
  }
  // 走过的路程按弧长取（先横走，再竖走），缓入缓出；身后拖两个渐淡的残影
  const lx = Math.abs(ex - x0)
  const ly = Math.abs(y0 - y1)
  const at = (tt: number): [number, number] => {
    const e = tt * tt * (3 - 2 * tt)
    const d = (out ? e : 1 - e) * (lx + ly)
    return d < lx ? [x0 + Math.sign(ex - x0) * d, y0] : [ex, y0 + Math.sign(y1 - y0) * (d - lx)]
  }
  // 只在导线口一端淡入淡出；器件一端与仿真里的粒子直接交接
  const fade = Math.min(1, (out ? 1 - t : t) * 6)
  for (const [lag, a] of [[0.08, 0.35], [0.04, 0.6]] as const) {
    const [x, y] = at(Math.max(0, t - lag))
    g.circle(x, y, R * 0.7).fill({ color: c.e, alpha: a * fade })
  }
  const [x, y] = at(t)
  g.circle(x, y, R).fill({ color: c.e, alpha: fade }).stroke({ width: 1.4, color: c.ink, alpha: 0.7 * fade })
}

/**
 * 接触处的一次进出。电子沿"接触点 → 电极 → 导线"（out）或反向（in）移动；
 * who = 1 时还画那个空穴：out 是导线抽走价电子、原地留下新空穴，in 是导线送来的电子把到达的空穴填掉
 */
interface Hop {
  side: 'A' | 'K' | 'B'
  who: 0 | 1
  out: boolean
  y: number
  uid: number
  age: number
  /** 这次进出让珠串前进多少（out 在电子到达导线时才推进，in 在出发时就推进） */
  slot: number
}

export class Circuit implements StageCircuit {
  readonly g = new Graphics()
  /** 电池的 + / − 号 */
  readonly texts: Text[] = ['+', '−'].map((s) => {
    const t = new Text({ text: s, style: { fontSize: 15, fontWeight: '800', fill: 0xffffff } })
    t.anchor.set(0.5)
    return t
  })
  private hops: Hop[] = []
  /** 从导线进入器件、还在电极上走的电子：仿真里它已经出现在接触点，等动画走到才显示 */
  readonly incoming = new Set<number>()
  /** 导线里电子珠子的位移（单位：珠距）；target 由接触事件推进，pos 平滑跟随 */
  private beadPos = 0
  private beadTarget = 0
  /**
   * 交流小信号（0.7）时电容充放电造成的额外位移（单位：珠距），由舞台按交流相位给出：
   * 结电荷随电压增减时，导线里的电子跟着来回挪，这就是电容电流。粒子仿真里每种载流子总数固定，没有这部分，所以单独加上
   */
  capShift = 0

  constructor(private ctx: StageCtx) {}

  setFont(family: string, fill: number) {
    for (const t of this.texts) {
      t.style.fontFamily = family
      t.style.fill = fill
    }
  }

  clear() {
    for (const h of this.hops) if (h.out) this.beadTarget += h.slot
    this.hops.length = 0
    this.incoming.clear()
  }

  onContact(e: ContactEvent) {
    // 导线是"不可压缩"的电子链：A 端流出或 K 端流入一个电子，整条链前进半格（两端合起来一格）
    const half = Math.min(1, 40 / this.ctx.sim.target) * 0.5
    const slot = e.out === (e.side === 'A') ? half : -half
    if (this.hops.length >= HOP_MAX) {
      this.beadTarget += slot
      return
    }
    if (!e.out) this.beadTarget += slot
    if (!e.out && e.who === 0) this.incoming.add(e.uid)
    this.hops.push({ side: e.side, who: e.who, out: e.out, y: e.y, uid: e.uid, age: 0, slot })
  }

  /** dt：真实帧间隔；fdt：特效用的时间（暂停时为 0） */
  update(dt: number, fdt: number) {
    for (const h of this.hops) {
      h.age += fdt
      // 流出的电子走到导线口，珠串才前进
      if (h.age < HOP_LIFE) continue
      if (h.out) this.beadTarget += h.slot
      else this.incoming.delete(h.uid)
    }
    this.hops = this.hops.filter((h) => h.age < HOP_LIFE)
    this.beadPos += (this.beadTarget - this.beadPos) * Math.min(1, dt * 6)
  }

  /** 珠子速度只表示方向和多少，不代表真实漂移速度（铜线中真实漂移只有约 μm/s） */
  draw() {
    const { ctx, g } = this
    g.clear()
    const { devX0, devW, devY0, wireY } = ctx.L
    const c = ctx.c
    const wire = hexToNum(ctx.p.inkSoft)
    const ax = devX0 - 7.5
    const kx = devX0 + devW + 7.5
    const y1 = devY0 - 4
    const cx = (ax + kx) / 2
    const gap = 9
    g.moveTo(ax, y1).lineTo(ax, wireY).lineTo(cx - gap, wireY)
    g.moveTo(cx + gap, wireY).lineTo(kx, wireY).lineTo(kx, y1)
    g.stroke({ width: 2.6, color: wire, alpha: 0.9, join: 'round', cap: 'round' })
    // 电池：长线为正极。正偏时正极接 A，反偏时翻转；零偏时相当于短路
    const sgn = ctx.sim.biasSign
    const on = sgn !== 0
    const a = on ? 1 : 0.35
    const pm = drawBattery(g, cx, wireY, gap, sgn >= 0, c.ink, a)
    if (!on) g.moveTo(cx - gap, wireY).lineTo(cx + gap, wireY).stroke({ width: 2, color: wire, alpha: 0.6 })
    const [tp, tm] = this.texts
    tp.x = pm.plusX
    tm.x = pm.minusX
    tp.y = tm.y = wireY - 14
    tp.alpha = tm.alpha = a
    // 导线里的电子珠子：A 端电极 → 顶边 → K 端电极
    drawBeads(g, [[ax, y1], [ax, wireY], [kx, wireY], [kx, y1]], this.beadPos + this.capShift, c.e, (x, y) => Math.abs(x - cx) < gap + 3 && Math.abs(y - wireY) < 0.5)
    for (const h of this.hops) this.drawHop(h, h.side === 'A' ? devX0 : devX0 + devW, h.side === 'A' ? ax : kx, y1)
  }

  /**
   * 一次进出：空穴（若有）画在接触点，电子沿"接触点 → 电极中线 → 导线口"移动。
   * 送进器件的电子在仿真里已经开始走动，动画的终点取它此刻的位置，交接时不跳
   */
  private drawHop(h: Hop, edgeX: number, ex: number, y1: number) {
    const { ctx } = this
    let y0 = ctx.Y(h.y)
    if (!h.out && h.who === 0) {
      const E = ctx.sim.electrons
      const i = E.find(h.uid)
      if (i >= 0) {
        edgeX = ctx.X(E.x[i])
        y0 = ctx.Y(E.y[i])
      }
    }
    drawHopPath(this.g, ctx, h.who, h.out, h.age / HOP_LIFE, edgeX, y0, ex, y1)
  }
}

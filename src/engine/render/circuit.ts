// 外电路：A 端 → 导线 → 电池 → 导线 → K 端；导线里的电子珠子，以及接触处电子在器件与导线之间的进出
import { Graphics, Text } from 'pixi.js'
import { hexToNum } from '../../design/tokens'
import type { ContactEvent } from '../physics/pnSim'
import type { StageCtx } from './stage'

/** 一次进出的动画时长（真实秒）：电子沿金属电极在接触点与导线之间走一趟 */
const HOP_LIFE = 0.8
/** 同时画的进出动画上限；超出的只推进珠串，不画 */
const HOP_MAX = 48
const BEAD_GAP = 24

/**
 * 接触处的一次进出。电子沿"接触点 → 电极 → 导线"（out）或反向（in）移动；
 * who = 1 时还画那个空穴：out 是导线抽走价电子、原地留下新空穴，in 是导线送来的电子把到达的空穴填掉
 */
interface Hop {
  side: 'A' | 'K'
  who: 0 | 1
  out: boolean
  y: number
  uid: number
  age: number
  /** 这次进出让珠串前进多少（out 在电子到达导线时才推进，in 在出发时就推进） */
  slot: number
}

export class Circuit {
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
    const plusLeft = sgn >= 0
    const xl = cx - gap
    const xr = cx + gap
    const longX = plusLeft ? xl : xr
    const shortX = plusLeft ? xr : xl
    const a = on ? 1 : 0.35
    g.moveTo(longX, wireY - 13).lineTo(longX, wireY + 13).stroke({ width: 2.6, color: c.ink, alpha: a })
    g.moveTo(shortX, wireY - 7).lineTo(shortX, wireY + 7).stroke({ width: 5, color: c.ink, alpha: a })
    if (!on) g.moveTo(xl, wireY).lineTo(xr, wireY).stroke({ width: 2, color: wire, alpha: 0.6 })
    const [tp, tm] = this.texts
    tp.x = longX + (plusLeft ? -9 : 9)
    tm.x = shortX + (plusLeft ? 9 : -9)
    tp.y = tm.y = wireY - 14
    tp.alpha = tm.alpha = a
    // 导线里的电子珠子
    const lenA = y1 - wireY
    const lenTop = kx - ax
    const total = lenA * 2 + lenTop
    const at = (s: number): [number, number] => {
      if (s < lenA) return [ax, y1 - s]
      if (s < lenA + lenTop) return [ax + (s - lenA), wireY]
      return [kx, wireY + (s - lenA - lenTop)]
    }
    const n = Math.floor(total / BEAD_GAP)
    const off = ((((this.beadPos + this.capShift) * BEAD_GAP) % total) + total) % total
    for (let k = 0; k < n; k++) {
      const s = (k * BEAD_GAP + off) % total
      const [x, y] = at(s)
      if (Math.abs(x - cx) < gap + 3 && y === wireY) continue
      g.circle(x, y, 3.4).fill({ color: c.e, alpha: 0.9 })
    }
    for (const h of this.hops) this.drawHop(h, h.side === 'A' ? devX0 : devX0 + devW, h.side === 'A' ? ax : kx, y1)
  }

  /**
   * 一次进出：空穴（若有）画在接触点，电子沿"接触点 → 电极中线 → 导线口"移动。
   * 送进器件的电子在仿真里已经开始走动，动画的终点取它此刻的位置，交接时不跳
   */
  private drawHop(h: Hop, edgeX: number, ex: number, y1: number) {
    const { ctx, g } = this
    const c = ctx.c
    const t = h.age / HOP_LIFE
    let y0 = ctx.Y(h.y)
    if (!h.out && h.who === 0) {
      const E = ctx.sim.electrons
      const i = E.find(h.uid)
      if (i >= 0) {
        edgeX = ctx.X(E.x[i])
        y0 = ctx.Y(E.y[i])
      }
    }
    const R = Math.max(3.4, ctx.carrierR * 0.85)
    if (h.who === 1) {
      // out：价电子被抽走，原地闪出一个新空穴（圈向外扩开后淡去）；in：到达的空穴停在接触处，等电子落下时才缩小消失
      const r = h.out ? R * (1.3 + 1.2 * Math.min(1, t * 2)) : R * 1.15 * Math.min(1, Math.max(0, (1 - t) / 0.25))
      const a = h.out ? Math.max(0, 1 - t * 1.6) : 0.95
      if (r > 0.5 && a > 0) g.circle(edgeX, y0, r).stroke({ width: 2.2, color: c.h, alpha: a })
    }
    // 走过的路程按弧长取（先横穿到电极中线，再沿电极竖直走到导线口），缓入缓出；身后拖两个渐淡的残影
    const lx = Math.abs(ex - edgeX)
    const ly = Math.abs(y0 - y1)
    const at = (tt: number): [number, number] => {
      const e = tt * tt * (3 - 2 * tt)
      const d = (h.out ? e : 1 - e) * (lx + ly)
      return d < lx ? [edgeX + Math.sign(ex - edgeX) * d, y0] : [ex, y0 + Math.sign(y1 - y0) * (d - lx)]
    }
    // 只在导线口一端淡入淡出；器件一端与仿真里的粒子直接交接
    const fade = Math.min(1, (h.out ? 1 - t : t) * 6)
    for (const [lag, a] of [[0.08, 0.35], [0.04, 0.6]] as const) {
      const [x, y] = at(Math.max(0, t - lag))
      g.circle(x, y, R * 0.7).fill({ color: c.e, alpha: a * fade })
    }
    const [x, y] = at(t)
    g.circle(x, y, R).fill({ color: c.e, alpha: fade }).stroke({ width: 1.4, color: c.ink, alpha: 0.7 * fade })
  }
}

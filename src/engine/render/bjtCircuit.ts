// BJT 舞台（2.1）的外电路：共发射极接法的两个回路，都从发射极（左侧电极）出发。
//  - 集电极回路（上边）：发射极 → 导线 → 电池 U_CE（正极接集电极）→ 集电极（右侧电极）
//  - 基极回路（下边）：发射极 → 导线 → 电池 U_BE（正极接基极）→ 基极接触（基区下边沿的金属片）
// 导线里的珠子：电子在集电极回路里从集电极流回发射极、在基极回路里从基极流回发射极，珠串各自只按本回路那一端的事件前进，
// 长期看两条珠串的快慢正好是 I_C、I_B（发射极流入的电子 I_E = I_C + I_B，只画进出动画）。
// 画法（电池、珠串、一次进出）与二极管舞台的外电路共用（circuit.ts）
import { Graphics, Text } from 'pixi.js'
import { hexToNum } from '../../design/tokens'
import type { ContactEvent } from '../physics/pnSim'
import type { BjtSim } from '../physics/bjtSim'
import { BJT_SIM } from '../physics/bjtSim'
import { HOP_LIFE, HOP_MAX, drawBattery, drawBeads, drawHopPath, type StageCircuit } from './circuit'
import type { StageCtx } from './stage'

type Loop = 'top' | 'bot'

interface Hop {
  side: ContactEvent['side']
  loop: Loop
  who: 0 | 1
  out: boolean
  /** 接触点：仿真坐标（x 只对基极有意义：空穴出现的位置） */
  x: number
  y: number
  uid: number
  age: number
  slot: number
}

const GAP = 9

export class BjtCircuit implements StageCircuit {
  readonly g = new Graphics()
  /** 两个电池的 +、− 号：集电极回路、基极回路 */
  readonly texts: Text[] = ['+', '−', '+', '−'].map((s) => {
    const t = new Text({ text: s, style: { fontSize: 15, fontWeight: '800', fill: 0xffffff } })
    t.anchor.set(0.5)
    return t
  })
  readonly incoming = new Set<number>()
  capShift = 0
  private hops: Hop[] = []
  private pos = { top: 0, bot: 0 }
  private target = { top: 0, bot: 0 }
  /** 两个回路从器件流出、还没在发射极"配上"的电子数（只用来决定发射极的进出动画画在哪个回路上） */
  private owe = { top: 0, bot: 0 }

  constructor(private ctx: StageCtx) {}

  private get sim() {
    return this.ctx.sim as BjtSim
  }

  setFont(family: string, fill: number) {
    for (const t of this.texts) {
      t.style.fontFamily = family
      t.style.fill = fill
    }
  }

  clear() {
    for (const h of this.hops) if (h.out) this.target[h.loop] += h.slot
    this.hops.length = 0
    this.incoming.clear()
    this.owe.top = this.owe.bot = 0
  }

  onContact(e: ContactEvent) {
    const half = Math.min(1, 40 / this.ctx.sim.target) * 0.5
    // 珠串只随本回路自己那一端（集电极 K、基极 B）的事件前进，所以两条珠串的快慢就是 I_C、I_B；
    // 发射极（A）的事件只画进出动画（路径画在最近"欠"得多的回路上），不推动珠串
    let loop: Loop
    let slot = 0
    if (e.side === 'K' || e.side === 'B') {
      loop = e.side === 'K' ? 'top' : 'bot'
      if (e.out) this.owe[loop]++
      // 电子流出到导线 = 沿回路流向发射极（珠串位移为负）
      slot = e.out ? -half : half
    } else {
      loop = this.owe.bot > this.owe.top ? 'bot' : 'top'
      if (!e.out) this.owe[loop] = Math.max(0, this.owe[loop] - 1)
    }
    let x = 0
    if (e.side === 'B') {
      const H = this.sim.holes
      const i = H.find(e.uid)
      x = i >= 0 ? H.x[i] : (BJT_SIM.XE + this.sim.xb) / 2
    }
    if (this.hops.length >= HOP_MAX) {
      this.target[loop] += slot
      return
    }
    if (!e.out) this.target[loop] += slot
    if (!e.out && e.who === 0) this.incoming.add(e.uid)
    this.hops.push({ side: e.side, loop, who: e.who, out: e.out, x, y: e.y, uid: e.uid, age: 0, slot })
  }

  update(dt: number, fdt: number) {
    for (const h of this.hops) {
      h.age += fdt
      if (h.age < HOP_LIFE) continue
      if (h.out) this.target[h.loop] += h.slot
      else this.incoming.delete(h.uid)
    }
    this.hops = this.hops.filter((h) => h.age < HOP_LIFE)
    const k = Math.min(1, dt * 6)
    this.pos.top += (this.target.top - this.pos.top) * k
    this.pos.bot += (this.target.bot - this.pos.bot) * k
  }

  /** 基极接触片的中心与半宽（像素）：薄基区就是整个基区宽，厚基区取中间一段 */
  private pad() {
    const { ctx } = this
    const x0 = ctx.X(BJT_SIM.XE)
    const x1 = ctx.X(this.sim.xb)
    return { cx: (x0 + x1) / 2, hw: Math.min((x1 - x0) / 2 - 2, 34) }
  }

  draw() {
    const { ctx, g } = this
    g.clear()
    const { devX0, devW, devY0, devH, wireY, padB } = ctx.L
    const c = ctx.c
    const wire = hexToNum(ctx.p.inkSoft)
    const metal = hexToNum(ctx.p.inkSoft)
    const ax = devX0 - 7.5
    const kx = devX0 + devW + 7.5
    const yTop = devY0 - 4
    const yBot = devY0 + devH + 4
    const wireB = devY0 + devH + padB * 0.62
    const { cx: bx, hw } = this.pad()
    const devBot = devY0 + devH

    // 基极接触片（金属），贴在基区下边沿
    g.roundRect(bx - hw, devBot - 1, hw * 2, 8, 2).fill({ color: metal, alpha: 0.9 })

    // 集电极回路：电池靠右（正极接集电极）
    const cT = devX0 + devW * 0.62
    g.moveTo(ax, yTop).lineTo(ax, wireY).lineTo(cT - GAP, wireY)
    g.moveTo(cT + GAP, wireY).lineTo(kx, wireY).lineTo(kx, yTop)
    // 基极回路：电池在发射极与基极之间（正极接基极）
    const cB = (ax + bx) / 2
    g.moveTo(ax, yBot).lineTo(ax, wireB).lineTo(cB - GAP, wireB)
    g.moveTo(cB + GAP, wireB).lineTo(bx, wireB).lineTo(bx, devBot + 7)
    g.stroke({ width: 2.6, color: wire, alpha: 0.9, join: 'round', cap: 'round' })

    const pT = drawBattery(g, cT, wireY, GAP, false, c.ink, 1)
    const pB = drawBattery(g, cB, wireB, GAP, false, c.ink, 1)
    const [tp, tm, bp, bm] = this.texts
    tp.x = pT.plusX
    tm.x = pT.minusX
    tp.y = tm.y = wireY - 14
    bp.x = pB.plusX
    bm.x = pB.minusX
    bp.y = bm.y = wireB + 15

    // 珠串：沿"发射极 → 回路 → 另一端"排列，电子流向发射极时位移为负
    drawBeads(g, [[ax, yTop], [ax, wireY], [kx, wireY], [kx, yTop]], this.pos.top, c.e, (x, y) => Math.abs(x - cT) < GAP + 3 && Math.abs(y - wireY) < 0.5)
    drawBeads(g, [[ax, yBot], [ax, wireB], [bx, wireB], [bx, devBot + 7]], this.pos.bot, c.e, (x, y) => Math.abs(x - cB) < GAP + 3 && Math.abs(y - wireB) < 0.5)

    for (const h of this.hops) this.drawHop(h, ax, kx, yTop, yBot, wireB, bx)
  }

  private drawHop(h: Hop, ax: number, kx: number, yTop: number, yBot: number, wireB: number, bx: number) {
    const { ctx } = this
    const t = h.age / HOP_LIFE
    if (h.side === 'B') {
      // 基极：空穴出现在基区下边沿，电子沿基极接触片走到导线
      drawHopPath(this.g, ctx, h.who, h.out, t, ctx.X(h.x), ctx.Y(h.y), bx, wireB)
      return
    }
    let x0 = h.side === 'A' ? ctx.L.devX0 : ctx.L.devX0 + ctx.L.devW
    let y0 = ctx.Y(h.y)
    if (!h.out && h.who === 0) {
      const E = ctx.sim.electrons
      const i = E.find(h.uid)
      if (i >= 0) {
        x0 = ctx.X(E.x[i])
        y0 = ctx.Y(E.y[i])
      }
    }
    const ex = h.side === 'A' ? ax : kx
    drawHopPath(this.g, ctx, h.who, h.out, t, x0, y0, ex, h.loop === 'bot' ? yBot : yTop)
  }
}

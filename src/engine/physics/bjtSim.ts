// 2.1 的 NPN 晶体管载流子粒子仿真：第 0 章 PnSim 的子类，N⁺ 发射区、P 基区、N 集电区是同一套粒子。
//
// 运动、复合（成对消失）、欧姆接触、外电路事件都沿用 PnSim，这里只改写：
//  - 几何：发射区 [0, xe]、基区 [xe, xb]、集电区 [xb, 1]。集电结的耗尽层画在集电区一侧 [xb, xd]（集电区比基区淡）；
//    发射结正偏、耗尽层很薄，不画。基区宽度可换：厚基区（比电子的扩散长度长得多）与薄基区。
//  - 密度（压缩示意）：发射区电子 : 基区空穴 : 集电区电子 = 12 : 1 : 0.75（真实约 10²⁰ : 10¹⁷ : 10¹⁵）。
//  - 寿命：基区里电子的寿命 τ 使扩散长度 L = √(D_n τ) 为舞台上的固定值；发射区重掺杂，反注入的空穴寿命短得多（τ/30）。
//  - 发射结：一道零宽度的台阶，电子从发射区进基区要爬 B_E（kT），空穴从基区进发射区也要爬同样高的 B_E——
//    同一个势垒，两边按各自的多子浓度注入：电子注入 ∝ n_E e^{−B}，空穴反注入 ∝ p_B e^{−B}，
//    发射区比基区浓得多，所以注入的几乎都是电子（发射效率高）。
//    台阶按能量过滤：撞上台阶的载流子 x 方向动能 mv²/2 超过 B_E·kT 才过得去（过去后速度变慢），否则弹回；
//    麦克斯韦分布下过得去的比例正好是 e^{−B_E}。台阶没有宽度，就不会有载流子"停在势垒中间"。
//  - 集电结反偏：耗尽层里的电场把电子扫向集电极（速度示意，同第 1 章）；空穴撞上集电结就弹回（势垒很高）。
//  - 基区里的电子按寿命 τ 与空穴成对复合（第 0 章的复合规则）；扩散长度 L = √(D_n τ) 是舞台上的固定值，
//    基区比 L 短得多时电子大多穿过去，比 L 长得多时大多复合掉。
//  - 基极按需补空穴，使基区保持电中性（空穴 = 受主 + 注入的电子）：补进来的空穴数就是基极电流。
//    两种给法：
//    · 'voltage'：发射结电压固定（B_E 固定）——2.1-2、2.1-3 比较厚 / 薄基区；
//    · 'current'：给定基极电流 I_B，B_E 取成"消耗掉的空穴正好等于 I_B"的值（2.1-4）。小注入时注入 ∝ e^{−B_E}，
//      复合与反注入都与注入成正比，所以 B_E = B_E0 + ln(I_B0/I_B)，I_B0 是 B_E0 时测得的基极电流（见 IB0）。
//      真实器件里正是如此：送进基区的空穴多了，基区电位升高、发射结势垒降低、注入增多，直到消耗与送进相等。
//  - 发射区、集电区的多子由各自的电极补足；基极接触画在基区下边沿，补进来的空穴从那里出现。
import { gauss, reflectAt } from './particlePool'
import { BINS, PnSim, type ContactEvent, type DopedRegion, type Kind } from './pnSim'

export type BjtDrive = 'voltage' | 'current'

export const BJT_SIM = {
  /** 发射区右端（舞台宽度为 1；与复合统计的分列对齐：12/64） */
  XE: 0.1875,
  /** 薄基区、厚基区的宽度（4/64、38/64） */
  WB_THIN: 0.0625,
  WB_THICK: 0.59375,
  /** 集电结耗尽层的宽度（反偏，示意） */
  WD: 0.1,
  /** 默认粒子数下发射区的电子个数 */
  HEAVY: 360,
  /** 基区空穴、集电区电子的线密度与发射区电子之比 */
  RB: 1 / 12,
  RC: 1 / 16,
  /** 发射区少子（空穴）寿命与基区少子寿命之比 */
  TAU_E: 1 / 30,
  /** 热运动速度与阻尼（舞台单位）：D_n = v_th²/γ ≈ 0.015 */
  VTH: 0.35,
  GAMMA: 8,
  /** 基区电子的扩散长度（舞台宽度）：薄基区约为它的 0.31 倍、厚基区约 3 倍 */
  L: 0.2,
  /** 电压驱动时，基区靠发射结一端注入的电子浓度与基区空穴浓度之比（小注入） */
  INJ: 0.25,
  /** 发射结台阶的上限（kT）：截止 */
  BMAX: 14,
  /** 集电结耗尽层把电子扫向集电极的速度（舞台宽度/秒，示意） */
  VDEP: 0.9,
  /** 薄基区、电压驱动（台阶 B_E0）时测得的基极电流（个/秒，默认粒子数；见 tests/bjtSim.test.ts），与粒子数成正比 */
  IB0: 0.86,
}

const { XE, BMAX } = BJT_SIM

/** 各区载流子个数 */
export interface BjtCensus {
  /** 发射区电子、发射区空穴（反注入的）、基区空穴、基区电子（注入的）、集电区中性区的电子 */
  eE: number
  hE: number
  hB: number
  eB: number
  eC: number
}

/** 外电路计数（净值）：A 端流出的电子（发射极流入时为负）、K 端流入的电子（集电极流出时为负）、基极送进的空穴 */
export interface BjtCounts {
  outA: number
  inK: number
  inB: number
}

export class BjtSim extends PnSim {
  drive: BjtDrive = 'voltage'
  /** 电流驱动时基极送进空穴的速率（个/秒，舞台） */
  ib = 0
  readonly wb: number
  readonly xb: number
  readonly xd: number
  counts: BjtCounts = { outA: 0, inK: 0, inB: 0 }
  /** 计数器上次清零时的仿真时刻（可视秒） */
  countT0 = 0
  census: BjtCensus = { eE: 0, hE: 0, hB: 0, eB: 0, eC: 0 }
  /** 发射结台阶（kT）：电压驱动时固定；电流驱动时由反馈调节 */
  private bE = 0
  /** 电压驱动时的台阶值（按 INJ 定） */
  private bE0 = 0
  /** 发射区、集电区里电子的平均漂移速度（舞台宽度/秒），按测得的过结电子流定 */
  private fluxIn = 0
  private fluxOut = 0
  private crossedE = 0
  private crossedC = 0
  private ready = false

  /** perType：发射区的电子个数（粒子数滑块）；wb：基区宽度 */
  constructor(perType = BJT_SIM.HEAVY, wb = BJT_SIM.WB_THIN, H = 0.5) {
    super(perType, H)
    this.wb = wb
    this.xb = XE + wb
    this.xd = Math.min(0.96, this.xb + BJT_SIM.WD)
    this.vth = BJT_SIM.VTH
    this.gamma = BJT_SIM.GAMMA
    const Dn = this.diffusivity(0)
    this.tau = (BJT_SIM.L * BJT_SIM.L) / Dn
    this.bE0 = Math.log(this.rhoE / (BJT_SIM.INJ * this.rhoB))
    this.bE = this.bE0
    this.ready = true
    this.reset()
  }

  // ───────────── 各区的密度与个数（随粒子数滑块缩放） ─────────────

  private get rhoE() {
    return this.target / XE
  }

  private get rhoB() {
    return this.rhoE * BJT_SIM.RB
  }

  private get rhoC() {
    return this.rhoE * BJT_SIM.RC
  }

  /** 基区空穴、集电区中性区电子的目标个数（电中性） */
  get targetB() {
    return Math.round(this.rhoB * this.wb)
  }

  private get targetC() {
    return Math.round(this.rhoC * (1 - this.xd))
  }


  /** 换驱动方式。电流驱动：I_B（个/秒）→ 台阶 B_E0 + ln(I_B0/I_B)（I_B0 按粒子数缩放）；I_B = 0 时台阶取上限（截止） */
  setDrive(drive: BjtDrive, ib = this.ib) {
    this.drive = drive
    this.ib = Math.max(0, ib)
    const ib0 = (BJT_SIM.IB0 * this.target) / BJT_SIM.HEAVY
    this.bE = drive === 'voltage' ? this.bE0 : this.ib > 1e-6 ? Math.min(BMAX, this.bE0 + Math.log(ib0 / this.ib)) : BMAX
  }

  /** 发射极流入、集电极流出的电子个数，基极送进的空穴个数（自上次清零，净值） */
  get flow() {
    return { e: -this.counts.outA, b: this.counts.inB, c: -this.counts.inK }
  }

  // ───────────── 几何 ─────────────

  get regions(): DopedRegion[] {
    return [
      { x0: 0, x1: XE, kind: 'n', level: 4 },
      { x0: XE, x1: this.xb, kind: 'p', level: 1 },
      { x0: this.xb, x1: 1, kind: 'n', level: 1 / 2, ions: Math.round(this.rhoC * (1 - this.xb)) },
    ]
  }

  /** 集电结的耗尽层（发射结的很薄，不画） */
  get depletion(): [number, number] {
    return [this.xb, this.xd]
  }

  get w() {
    return this.xd - this.xb
  }

  /** 外电路的电池都接着：画成"有偏置" */
  get biasSign(): 1 {
    return 1
  }

  /** 集电结耗尽层里的电场：由集电区指向基区（−x），靠近结处最强 */
  fieldRel(x: number) {
    if (x <= this.xb || x >= this.xd) return 0
    return -(0.35 + 0.65 * ((this.xd - x) / (this.xd - this.xb)))
  }

  get fieldSpan(): [number, number] {
    return [this.xb, this.xd]
  }

  get drawTarget() {
    // 粒子大小按发射区（最浓）的密度定，与第 1 章 PiN 舞台的 P⁺ 区一样
    return (900 * this.target) / XE / 1800
  }

  get majorityPerBin() {
    return this.rhoE / 64
  }

  // ───────────── 初始布置 ─────────────

  protected get capacity() {
    if (!this.ready) return Math.round(this.target * 2)
    return Math.round(this.target * 1.6 + this.rhoC + this.rhoB * this.wb * 1.5 + 200)
  }

  protected populate() {
    if (!this.ready) return
    for (let i = 0; i < this.target; i++) this.spawnAt(0, Math.random() * XE)
    for (let i = 0; i < this.targetB; i++) this.spawnAt(1, XE + Math.random() * this.wb)
    for (let i = 0; i < this.targetC; i++) this.spawnAt(0, this.xd + Math.random() * (1 - this.xd))
  }

  /** 没有热产生（n_i 极小），复合的局部浓度下限同第 1 章 */
  protected calibrate() {
    this.niBin = 1e-3
  }

  protected get pairFloor() {
    return 0.3
  }

  protected tauAt(b: number) {
    return (b + 0.5) / BINS < XE ? this.tau * BJT_SIM.TAU_E : this.tau
  }

  resetCounters() {
    super.resetCounters()
    this.counts.inB = 0
    this.countT0 = this.t
  }

  reset() {
    super.reset()
    // 父类构造时也会调用（这时 counts 还没建好）
    if (this.counts) this.counts.inB = 0
    this.countT0 = this.t
  }

  // ───────────── 每步 ─────────────

  step(dtTotal: number) {
    const dt = Math.min(dtTotal, 1 / 20)
    super.step(dtTotal)
    const a = Math.min(1, dt / 2)
    this.fluxIn += (this.crossedE / dt - this.fluxIn) * a
    this.fluxOut += (this.crossedC / dt - this.fluxOut) * a
    this.crossedE = this.crossedC = 0
  }

  protected substep(dt: number) {
    this.count()
    super.substep(dt)
  }

  private count() {
    const c = this.census
    c.eE = c.hE = c.hB = c.eB = c.eC = 0
    const E = this.electrons
    const Hh = this.holes
    for (let i = 0; i < E.cap; i++) {
      if (!E.alive[i]) continue
      const x = E.x[i]
      if (x < XE) c.eE++
      else if (x < this.xb) c.eB++
      else if (x >= this.xd) c.eC++
    }
    for (let i = 0; i < Hh.cap; i++) {
      if (!Hh.alive[i]) continue
      const x = Hh.x[i]
      if (x < XE) c.hE++
      else if (x < this.xb) c.hB++
    }
  }

  protected accel(kind: Kind, x: number) {
    if (kind !== 0) return 0
    const g = this.gamma
    // 发射区：电子海洋整体向结漂移，把注入的电子送过去
    if (x < XE) return g * (Math.max(0, this.fluxIn) / this.rhoE)
    // 集电结耗尽层：电子被扫向集电极，结处最快
    if (x > this.xb && x < this.xd) return g * BJT_SIM.VDEP * (0.25 + 0.75 * ((this.xd - x) / (this.xd - this.xb)))
    // 集电区：电子流向集电极
    if (x >= this.xd) return g * (Math.max(0, this.fluxOut) / this.rhoC)
    return 0
  }

  /**
   * 发射结的台阶（零宽度，按能量过滤）与集电结对空穴的"墙"；顺便统计过结的电子。
   * 电子向 +x、空穴向 −x 越过发射结是爬坡：x 方向动能（以 kT 计）vx²/(2v_th²) > B_E 才过得去，过去后 vx² 减去 2B_E·v_th²；
   * 反方向是下坡，vx² 加上 2B_E·v_th²
   */
  protected wall(kind: Kind, x0: number, x: number, vx: number) {
    if (kind === 0) {
      if (x0 < this.xb !== x < this.xb) this.crossedC += x >= this.xb ? 1 : -1
    } else if (x0 < this.xb && x >= this.xb) {
      return reflectAt(this.xb, x0, x)
    }
    if (x0 < XE === x < XE) return null
    const up = kind === 0 ? x >= XE : x < XE
    const e2 = 2 * this.bE * this.vth * this.vth
    if (up && vx * vx <= e2) return reflectAt(XE, x0, x)
    if (kind === 0) this.crossedE += x >= XE ? 1 : -1
    return { x, vx: Math.sign(vx) * Math.sqrt(up ? vx * vx - e2 : vx * vx + e2) }
  }

  /** 发射极：电子是多子，没超过个数时反射；反注入的空穴到达发射极被吸收 */
  protected keepAtA(kind: Kind) {
    return kind === 0 && this.census.eE <= this.target
  }

  /** 集电极：中性区的电子超过电中性所需时被吸收（流出到导线），否则反射 */
  protected keepAtK(kind: Kind) {
    return kind === 0 && this.census.eC <= this.targetC
  }

  /** 外电路事件：A 端记为发射极、K 端记为集电极，另外加基极 B */
  protected contact(side: ContactEvent['side'], who: Kind, out: boolean, y: number, uid: number) {
    if (side === 'B') {
      this.counts.inB += out ? 1 : -1
      this.events.push({ kind: 'contact', side, who, out, y, uid })
      return
    }
    super.contact(side, who, out, y, uid)
  }

  protected sources() {
    this.count()
    const c = this.census
    // 发射极送进电子，补满发射区
    for (; c.eE < this.target; c.eE++) {
      const i = this.spawnAt(0, 0.002)
      if (i < 0) break
      this.electrons.vx[i] = Math.abs(this.electrons.vx[i])
      this.contact('A', 0, false, this.electrons.y[i], this.electrons.uid[i])
    }
    // 集电极：中性区电子明显不够时才补（留 3 个的余量：边上的电子会暂时走进耗尽层、又被扫回来，
    // 若一少就补、一多就吸收，计数器会被这种来回的涨落带偏），多出来的从集电极流走（见 keepAtK）
    if (c.eC < this.targetC - 3) for (; c.eC < this.targetC; c.eC++) {
      const i = this.spawnAt(0, 0.998)
      if (i < 0) break
      this.electrons.vx[i] = -Math.abs(this.electrons.vx[i])
      this.contact('K', 0, false, this.electrons.y[i], this.electrons.uid[i])
    }
    // 基极送进空穴，补到电中性：受主（目标个数）加上注入进来、还没走的电子
    for (let n = this.targetB + c.eB - c.hB; n > 0; n--) this.baseHole()
  }

  /** 基极接触（基区下边沿）送进一个空穴：导线抽走一个价电子 */
  private baseHole() {
    const x = XE + 0.004 + Math.random() * (this.wb - 0.008)
    const y = this.H * (1 - 0.004)
    const i = this.holes.spawn(x, y, gauss() * this.vth, -Math.abs(gauss()) * this.vth)
    if (i < 0) return
    this.census.hB++
    this.contact('B', 1, true, y, this.holes.uid[i])
  }
}

// 示例肖特基二极管的载流子粒子仿真（1.6 舞台）：第 0 章 PnSim 的子类，金属、N⁻、N⁺ 三个区是同一套粒子。
//
// 运动、欧姆接触、外电路事件都沿用 PnSim，这里只改写：
//  - 几何：金属 [0, XM]、N⁻ [XM, XK]、N⁺ [XK, 1]。金属与 N⁺ 是电子的"海洋"（各 HEAVY 个），N⁻ 只有 BASE 个电子，
//    密度之比约 46 : 1（真实：金属约 10²² cm⁻³、N⁻ 约 1.7×10¹⁵，压缩示意）。没有空穴：只有电子导电，也就不复合、不产生。
//  - 势垒：从 N⁻ 一侧看，电子要爬上耗尽层里的一道坡（高 B，单位 kT，抛物线形），爬到界面就进入金属；
//    从金属一侧看是更高的 φ_B：金属里的电子撞到界面被弹回，只有极少数翻过去（热电子发射，按速率单独放进 N⁻）。
//    零偏时两个方向的电子流大致相等；正偏时 B 降低，N⁻ 的电子大量流进金属；反偏时 B 升高，
//    只剩金属翻过来的那一股（漏电流），它几乎与偏压无关、随温度猛涨——这就是热电子发射的图景。
//  - 耗尽层只在 N⁻ 一侧，宽度按真实的 √(U_bi ± U) 规律换算，只是零偏时画宽了一些（F0）。
//    金属一侧多出的电子（与裸露的施主等量）挤在界面上极薄的一层，画不出，只让金属里的个数多出这么多。
//  - "重新接触"：结形成的过程。N⁻ 靠近界面的电子流进金属，留下 ⊕，势垒随之建立。
//  - 正偏：N⁻ 区的电子整体向金属漂移（速度示意）；势垒按模型的势垒压降前馈，再按实测的过界面电子流修正。
//  - 反偏的漏电流：金属翻过来的电子数按真实漏电流的 LEAK_EXP 次方压缩（真实值跨 4 个数量级，示意），温度、电压都会改变它。
//  - 器件与几何可换（SkyGeo）：1.7 用同一把尺画 1200 V 的 Si 与 SiC 漂移区，SiC 的 N⁻ 只有 Si 的 1/10 长，器件画得短（span），
//    仿真坐标 0…1 对应器件全长，舞台上的长度、速度都按 span 换算，像素上与 1.6 的舞台一样。
import { gauss, poisson, reflectAt } from './particlePool'
import { PnSim, type DopedRegion, type Kind } from './pnSim'
import { SKY, type SkyDevice } from './schottky'

export type SkySimMode = 'eq' | 'forward' | 'reverse'

export interface SkySimBias {
  mode: SkySimMode
  /** 反向电压（V，正值） */
  urev: number
  /** 正向电流（A） */
  current: number
  /** 结温（°C），只影响漏电流 */
  tC: number
}

export const SKY_SIM = {
  /** 金属–N⁻ 界面、N⁻N⁺ 界面的位置（与 PiN 舞台的 P⁺N⁻、N⁻N⁺ 相同） */
  XM: 0.14,
  XK: 0.86,
  /** N⁻ 区原有电子个数（= 画出的施主个数）与金属、N⁺ 区的电子个数（默认粒子数时） */
  BASE: 40,
  HEAVY: 360,
  /** 零偏时从 N⁻ 一侧看的势垒高度（kT，舞台；真实 U_bi ≈ 0.50 V ≈ 19 kT） */
  BBI: 4,
  /** N⁻N⁺ 台阶的过渡宽度、势垒的上限（kT） */
  RAMP: 0.024,
  BMAX: 14,
  /** 零偏时耗尽层在舞台上占 N⁻ 的比例（真实约 5 %，画宽一些，接触时流进金属的电子才看得清） */
  F0: 0.2,
  /** 反偏时耗尽层电场把电子扫向 N⁺ 的速度（界面处，舞台宽度/秒；强场下漂移速度饱和，示意） */
  VDEP: 0.9,
  /** 30 A 时 N⁻ 区电子的漂移速度（舞台宽度/秒，示意） */
  VFWD: 0.25,
  /** 结形成（"重新接触"）的时长（秒） */
  FORM: 4,
  /** 反偏漏电流：200 V、25 °C 时金属翻进 N⁻ 的电子（个/秒），其他条件按真实漏电流的 LEAK_EXP 次方换算 */
  LEAK0: 0.25,
  LEAK_EXP: 0.4,
}

/** 台阶反馈的比例、积分增益（同 PinSim） */
const KP = 3
const KI = 0.5
const { XM, XK, BMAX } = SKY_SIM
/** 漏电流速率的参照（所有器件共用，才能互相比较）：1.6 的示例硅肖特基 200 V、25 °C */
const IR_REF = SKY.reverse(SKY.BV)

/** 器件与舞台几何 */
export interface SkyGeo {
  /** 模型（势垒、耗尽层、正向压降、漏电流） */
  dev: SkyDevice
  /** N⁻ 区在舞台上的长度，相对 1.6 舞台的 N⁻（1 = 一样长） */
  drift: number
  /** 默认粒子数时 N⁻ 区的施主个数 */
  base: number
  /** 零偏时耗尽层在舞台上占 N⁻ 的比例 */
  F0: number
  /** 电场箭头的参照（V/cm）：界面电场等于它时箭头最长 */
  eRef: number
  /** N⁻ 区的底色深浅（金属为 1） */
  level: number
}

export const SKY_GEO: SkyGeo = { dev: SKY, drift: 1, base: SKY_SIM.BASE, F0: SKY_SIM.F0, eRef: SKY.field(SKY.BV), level: 1 / 4 }

/** 各区电子个数：金属、N⁻ 中性区（耗尽层以外）、N⁺ */
export interface SkyCensus {
  eM: number
  eN: number
  eK: number
}

export class SkySim extends PnSim {
  bias: SkySimBias = { mode: 'eq', urev: 0, current: 30, tC: 25 }
  census: SkyCensus = { eM: 0, eN: 0, eK: 0 }
  /** 耗尽层占 N⁻ 的比例（舞台）：当前值与目标（目标还要乘结的形成进度） */
  private fdep = 0
  private fdepGoal = 0
  /** 从 N⁻ 一侧看的势垒：前馈值与积分修正（kT） */
  private bFF = 0
  private bI = 0
  /** N⁻N⁺ 台阶：前馈值与比例、积分修正 */
  private bhlFF = 0
  private bhlP = 0
  private bhlI = 0
  /** 本步向左越过界面（N⁻ → 金属）的电子数（净）与平滑后的电子流（个/秒） */
  private crossed = 0
  private crossFlux = 0
  /** 金属翻进 N⁻ 的电子累计个数（漏电流的计数，可清零） */
  emitted = 0
  private ready = false

  readonly geo: SkyGeo
  readonly dev: SkyDevice
  /** 器件全长相对 1.6 舞台的比例（1.6 为 1） */
  readonly span: number
  /** 金属–N⁻ 界面、N⁻N⁺ 界面的位置与 N⁻ 宽度（仿真坐标） */
  readonly xm: number
  readonly xk: number
  readonly wn: number
  /** N⁻N⁺ 台阶的过渡宽度（仿真坐标） */
  private readonly ramp: number
  /** 零偏时真实耗尽层占 N⁻ 的比例 */
  private readonly f0Real: number

  constructor(perType = SKY_SIM.HEAVY, geo: SkyGeo = SKY_GEO, H = 0.5) {
    super(perType, H)
    this.geo = geo
    this.dev = geo.dev
    this.span = XM + (XK - XM) * geo.drift + (1 - XK)
    this.xm = XM / this.span
    this.wn = ((XK - XM) * geo.drift) / this.span
    this.xk = this.xm + this.wn
    this.ramp = SKY_SIM.RAMP / this.span
    this.f0Real = this.dev.depletion(0) / this.dev.W
    // 热运动在像素上与 1.6 的舞台一样快
    this.vth /= this.span
    this.ready = true
    this.setBias(this.bias)
    this.fdep = this.fdepGoal
    this.reset()
  }

  /** 换偏置：粒子不重置，耗尽层约 0.5 s 内过渡 */
  setBias(b: SkySimBias) {
    const modeChanged = b.mode !== this.bias.mode
    this.bias = { ...b }
    const ubi = this.dev.ubi()
    let fReal = this.f0Real
    this.bFF = SKY_SIM.BBI
    if (b.mode === 'forward') {
      const ub = this.dev.forward(b.current).Ub
      this.bFF = SKY_SIM.BBI * Math.max(0, 1 - ub / ubi)
      fReal = Math.sqrt(Math.max(0, ubi - ub) / ubi) * this.f0Real
    } else if (b.mode === 'reverse') {
      this.bFF = Math.min(BMAX, (SKY_SIM.BBI * (ubi + b.urev)) / ubi)
      fReal = this.dev.depletion(b.urev) / this.dev.W
    }
    this.fdepGoal = this.stageFrac(fReal)
    this.bhlFF = Math.log(this.rhoM / this.rhoND)
    if (modeChanged) {
      this.bI = 0
      this.bhlI = this.bhlP = 0
      this.crossFlux = this.flux
    }
  }

  /** 真实耗尽层比例 → 舞台比例：零偏画成 F0，全耗尽仍为 1，中间线性拉伸；正偏按比例缩小 */
  private stageFrac(fReal: number) {
    const F0 = this.geo.F0
    const f0 = this.f0Real
    return fReal >= f0 ? F0 + ((1 - F0) * (fReal - f0)) / (1 - f0) : (F0 * fReal) / f0
  }

  /** 重新接触：粒子按"还没接触"重新布置（之后调用 reset），结在 FORM 秒内形成 */
  beginContact() {
    this.formation = 0
    this.fdep = 0
    this.contacting = true
  }

  /** 跳过接触过程：结直接处于形成后的状态（离开第 1 步时用，之后调用 reset 重新布置） */
  endContact() {
    this.formation = 1
    this.fdep = this.fdepGoal
    this.contacting = false
  }

  /** "重新接触"之后、结完全形成（进度到 1 且耗尽层跟上）之前为 true */
  private contacting = false

  // ───────────── 各区的粒子个数（随粒子数滑块缩放） ─────────────

  /** 金属、N⁺ 的电子线密度（个/舞台宽度） */
  private get rhoM() {
    return this.target / this.xm
  }

  private get heavyK() {
    return Math.round(this.rhoM * (1 - this.xk))
  }

  /** N⁻ 区原有电子（= 施主）的个数 */
  get base() {
    return (this.geo.base * this.target) / SKY_SIM.HEAVY
  }

  private get rhoND() {
    return this.base / this.wn
  }

  /** 耗尽层裸露的施主个数；金属里多出同样多的电子 */
  get exposed() {
    return this.base * this.fdep
  }

  private get targetM() {
    return Math.round(this.target + this.exposed)
  }

  private get targetEN() {
    return this.base - this.exposed
  }

  /**
   * 正偏时流过器件的电子流（个/秒）：同样的电流，各个器件的电子流一样多（按 1.6 舞台 30 A 时 N⁻ 区以 VFWD 漂移的电子流换算）；
   * N⁻ 区的电子漂移速度 = 电子流 / 线密度，电子越少跑得越快
   */
  private get flux() {
    if (this.bias.mode !== 'forward') return 0
    const ref = ((SKY_SIM.BASE * this.target) / SKY_SIM.HEAVY / (XK - XM)) * SKY_SIM.VFWD
    return (ref * this.bias.current) / 30
  }

  private get vF() {
    return this.flux / this.rhoND
  }

  /** 从 N⁻ 一侧看的势垒（kT） */
  get barrierKT() {
    return Math.min(BMAX, Math.max(-5, this.bFF + this.bI))
  }

  private get bhl() {
    return Math.max(0, this.bhlFF + this.bhlP + this.bhlI)
  }

  /**
   * 金属翻进 N⁻ 的电子（个/秒）。零偏、正偏时取与 N⁻ 翻进金属的热流相当的值（细致平衡，很少）；
   * 反偏时按真实漏电流换算
   */
  get emission() {
    if (this.bias.mode === 'reverse') return SKY_SIM.LEAK0 * (this.dev.reverse(this.bias.urev, this.bias.tC) / IR_REF) ** SKY_SIM.LEAK_EXP
    return ((this.rhoND * this.vth * Math.exp(-SKY_SIM.BBI)) / Math.sqrt(2 * Math.PI)) * this.formation
  }

  // ───────────── 几何 ─────────────

  get regions(): DopedRegion[] {
    return [
      { x0: 0, x1: this.xm, kind: 'm', level: 1, ions: 0 },
      { x0: this.xm, x1: this.xk, kind: 'n', level: this.geo.level, ions: Math.round(this.base) },
      { x0: this.xk, x1: 1, kind: 'n', level: 4 },
    ]
  }

  get depletion(): [number, number] {
    return [this.xm, this.xm + this.fdep * this.wn]
  }

  get w() {
    return this.fdep * this.wn
  }

  get biasSign() {
    const m = this.bias.mode
    return m === 'forward' ? 1 : m === 'reverse' ? -1 : 0
  }

  /** 正偏时 N⁻ 中性区也有电场（漂移区的欧姆压降），箭头画满 N⁻ */
  get fieldSpan(): [number, number] {
    return this.bias.mode === 'forward' ? [this.xm, this.xk] : this.depletion
  }

  /**
   * 耗尽层：电场由 N⁻ 的 ⊕ 指向金属（−x），界面处最强，以额定电压时的界面电场为 1；
   * 正偏时 N⁻ 中性区的电场指向阴极（+x），长度按电子的漂移速度示意（1.6 舞台 30 A 时为 0.25，最长 1）
   */
  fieldRel(x: number) {
    const { xm, xk } = this
    const [, dr] = this.depletion
    if (x > xm && x < dr) {
      const m = this.bias.mode
      const E1 = m === 'reverse' ? this.dev.field(this.bias.urev) : this.dev.field(0) * (m === 'forward' ? 0.3 : 1)
      return (-Math.max(0.12, Math.min(1, E1 / this.geo.eRef)) * this.formation * (dr - x)) / (dr - xm)
    }
    if (this.bias.mode === 'forward' && x >= dr && x < xk) return Math.min(1, (0.25 * this.vF * this.span) / SKY_SIM.VFWD)
    return 0
  }

  get drawTarget() {
    // 与 PinSim 相同：粒子大小按重掺杂区（这里是金属）的密度定
    // 器件画短了（span < 1）要按 span^2.5 补回，粒子半径才与 1.6 的舞台一样（同 PinSim）
    return ((900 * this.target) / XM / 1800) * this.span ** 2.5
  }

  get majorityPerBin() {
    return this.rhoM / 64
  }

  // ───────────── 初始布置 ─────────────

  protected get capacity() {
    // 父类构造时 geo 还没设好，先给一个够用的值（随后 reset 按实际几何重建）
    if (!this.ready) return Math.round(this.target * 8)
    return Math.round(this.target / XM + (120 * this.target) / SKY_SIM.HEAVY + 2 * this.base)
  }

  protected populate() {
    if (!this.ready) return
    const { xm, xk } = this
    const dr = xm + this.fdep * this.wn
    for (let i = 0; i < this.targetM; i++) this.spawnAt(0, Math.random() * xm)
    for (let i = 0; i < this.heavyK; i++) this.spawnAt(0, xk + Math.random() * (1 - xk))
    for (let i = 0; i < Math.round(this.targetEN); i++) this.spawnAt(0, dr + Math.random() * (xk - dr))
  }

  /** 没有空穴：不复合，也不产生（N⁻ 区的 n_i²/N_D 极小） */
  protected pairs() {}

  // ───────────── 每步 ─────────────

  /**
   * 器件画短了（span < 1）时热速度按 1/span 放大，一个子步走的距离相对势垒区变长：按 1/span 再细分时间步，
   * 免得电子一步就跨过很薄的势垒区
   */
  step(dtTotal: number) {
    // 先按 1/20 s 限制一帧的总时间（同 PnSim），再细分：几个不同 span 的舞台同屏时时钟一致
    const dt = Math.min(dtTotal, 1 / 20)
    const n = Math.max(1, Math.round(1 / this.span))
    for (let k = 0; k < n; k++) this.stepOnce(dt / n)
  }

  private stepOnce(dt: number) {
    if (this.formation < 1) this.formation = Math.min(1, this.formation + dt / SKY_SIM.FORM)
    else if (this.contacting && Math.abs(this.fdep - this.fdepGoal) < 0.01) this.contacting = false
    this.fdep += (this.fdepGoal * this.formation - this.fdep) * Math.min(1, dt * 2)
    this.count()
    // N⁻ 区电子个数的比例–积分修正（形成过程中不修正：多出来的电子要从界面流进金属）
    const eT = this.targetEN
    const errE = this.forming ? 0 : (this.census.eN - eT) / Math.max(3, eT)
    this.bhlP = KP * errE
    this.bhlI = Math.max(-3, Math.min(3, this.bhlI + KI * dt * errE))
    super.step(dt)
    this.crossFlux += (this.crossed / dt - this.crossFlux) * (dt / 3)
    this.crossed = 0
    // 正偏：过界面的电子流比漂移流多就加高势垒
    if (this.bias.mode === 'forward') {
      const F = Math.max(0.5, this.flux)
      this.bI = Math.max(-6, Math.min(4, this.bI + (0.4 * dt * (this.crossFlux - F)) / F))
    }
  }

  protected substep(dt: number) {
    this.count()
    super.substep(dt)
  }

  private count() {
    const c = this.census
    c.eM = c.eN = c.eK = 0
    const E = this.electrons
    // 形成过程中整个 N⁻ 一起算（多出来的电子还在耗尽层里）；之后只算中性区，正在穿过耗尽层的（漏电流）不算
    const { xm, xk } = this
    const dr = this.forming ? xm : this.depletion[1]
    for (let i = 0; i < E.cap; i++) {
      if (!E.alive[i]) continue
      const x = E.x[i]
      if (x < xm) c.eM++
      else if (x >= xk) c.eK++
      else if (x >= dr) c.eN++
    }
  }

  protected accel(kind: Kind, x: number) {
    if (kind !== 0) return 0
    const vth2 = this.vth * this.vth
    const g = this.gamma
    const { xm, xk, ramp } = this
    const [, dr] = this.depletion
    let a = 0
    // N⁻N⁺ 台阶：电子在 N⁻ 一侧势能高 bhl，被推向 N⁺
    if (x > xk && x < xk + ramp) a += (vth2 * this.bhl) / ramp
    if (x > xm && x < dr) {
      // 结正在形成：耗尽层里多出来的电子流进金属，留下 ⊕
      if (this.forming && this.census.eN > this.targetEN) a -= g * 0.6
      // 反偏：耗尽层的强电场把电子扫向 N⁺，界面处最快（速度示意，同 PinSim）
      else if (this.bias.mode === 'reverse') a += ((g * SKY_SIM.VDEP) / this.span) * (0.15 + 0.85 * (1 - (x - xm) / (dr - xm)))
      // 零偏、正偏：势能 U = B(1 − ξ)²（kT），电子被推离界面
      else a += (vth2 * 2 * this.barrierKT * (1 - (x - xm) / (dr - xm))) / (dr - xm)
    }
    const F = this.flux
    if (F > 0) {
      // 正偏：N⁻ 中性区的电子按 v_F 漂向金属；金属、N⁺ 的电子海洋按各自的密度把电流送走
      if (x >= dr && x < xk) a -= g * this.vF
      else if (x < xm || x > xk + ramp) a -= g * (F / this.rhoM)
    }
    return a
  }

  /** 金属里的电子撞到界面被弹回（翻过 φ_B 的另按发射速率放进 N⁻）；N⁻ 的电子到达界面就进入金属 */
  protected wall(kind: Kind, x0: number, x: number) {
    if (kind !== 0) return null
    const { xm, xk } = this
    if (x0 < xm && x >= xm) return reflectAt(xm, x0, x)
    if (x0 >= xm && x < xm) this.crossed++
    if (this.forming && x0 < xk !== x < xk) return reflectAt(xk, x0, x)
    return null
  }

  /**
   * 结正在形成（进度没到 1，或耗尽层还没跟上）：外电路不进不出、N⁺ 也不与 N⁻ 交换电子，
   * 只看 N⁻ 与金属之间的电荷转移——金属多出的电子正好等于 N⁻ 裸露的 ⊕
   */
  get forming() {
    return this.contacting
  }

  protected keepAtA(kind: Kind) {
    return kind === 0 && (this.forming || this.census.eM <= this.targetM)
  }

  protected keepAtK(kind: Kind) {
    return kind === 0 && (this.forming || this.census.eK <= this.heavyK)
  }

  /** 热电子发射：金属里离界面最近的一个电子翻进 N⁻ */
  private emitOne() {
    const E = this.electrons
    let best = -1
    const { xm } = this
    for (let i = 0; i < E.cap; i++) if (E.alive[i] && E.x[i] < xm && (best < 0 || E.x[i] > E.x[best])) best = i
    if (best < 0) return
    E.x[best] = xm + 0.003
    E.vx[best] = this.vth * (1 + Math.abs(gauss()))
    this.crossed--
    this.emitted++
  }

  /** 热电子发射；外电路补足金属与 N⁺ 的电子（金属少了，导线从 A 端送进来） */
  protected sources(dt: number) {
    for (let n = poisson(this.emission * dt); n > 0; n--) this.emitOne()
    this.count()
    // 结形成的过程中外电路不补电子（金属多出来的电子都是从 N⁻ 流过来的）
    if (this.forming) return
    const c = this.census
    for (; c.eM < this.targetM; c.eM++) {
      const i = this.spawnAt(0, 0.002)
      if (i < 0) break
      this.electrons.vx[i] = Math.abs(this.electrons.vx[i])
      this.contact('A', 0, false, this.electrons.y[i], this.electrons.uid[i])
    }
    for (; c.eK < this.heavyK; c.eK++) {
      const i = this.spawnAt(0, 0.998)
      if (i < 0) break
      this.electrons.vx[i] = -Math.abs(this.electrons.vx[i])
      this.contact('K', 0, false, this.electrons.y[i], this.electrons.uid[i])
    }
  }

  resetCounters() {
    super.resetCounters()
    this.emitted = 0
  }

  /** 重新布置时漏电计数也清零（PnSim.reset 只清外电路计数） */
  reset() {
    super.reset()
    this.emitted = 0
  }
}

// 2.5 二次击穿与安全工作区的数据（纯函数，便于测试）：
//  - MJE13007 手册（onsemi，Rev. 10，2025-04）图 6 正偏安全工作区、图 7 反偏安全工作区的读点（读图误差约 5–10 %）；
//  - 二次击穿的热正反馈示意模型（一排发射极条的温度与电流分配）；
//  - 关断轨迹（电阻负载、感性负载、感性负载 + RC 缓冲）。
import { SW } from '../../engine/physics/bjtSwitch'

type Pts = [number, number][]

// ───────────── 正偏安全工作区（图 6，T_C = 25 °C）─────────────

/**
 * 图 6 直流线的读点。手册在 15–35 V 这一段画得比按热阻算的 80 W 还高（20 V 约 5.6 A ≈ 110 W），
 * 与它自己的额定值（P_D = 80 W、I_C = 8 A）矛盾，手册没有说明原因；判断是否安全时取三者中最小的（见 dcLimit）
 */
export const FIG6_DC: Pts = [
  [10, 8.2], [13, 8.7], [15, 8.1], [20, 5.6], [25, 4.1], [30, 3.2], [35, 2.46], [40, 1.9], [50, 1.17], [60, 0.73], [70, 0.5],
  [80, 0.35], [100, 0.2], [120, 0.13], [150, 0.086], [200, 0.055], [250, 0.04], [300, 0.031], [350, 0.025], [400, 0.021],
]
/** 单次脉冲 5 ms、1 ms 的边界（脉冲电流上限 16 A） */
export const FBSOA_5MS: Pts = [
  [10, 16], [20, 16], [25, 11.5], [30, 8.7], [35, 6.9], [40, 5.5], [50, 3.95], [60, 2.42], [70, 1.52], [80, 0.99], [100, 0.53],
  [120, 0.39], [150, 0.265], [200, 0.161], [250, 0.111], [300, 0.081], [350, 0.062], [400, 0.054],
]
export const FBSOA_1MS: Pts = [
  [10, 16], [60, 16], [70, 13.4], [80, 11], [100, 7], [120, 3.8], [150, 1.6], [200, 0.6], [250, 0.44], [300, 0.39], [350, 0.35], [400, 0.33],
]
export const U_CEO_DS = 400
/** 直流额定电流（A） */
export const IC_MAX = 8
/** 发热限（T_C = 25 °C）：手册的额定功耗 P_D = 80 W（与按热阻算的 (150 − 25)/1.56 ≈ 80.1 W 一致，取额定值） */
export const P_THERMAL = 80

export type SoaLimit = 'wire' | 'thermal' | 'sb' | 'uceo'

/** 图 6 直流线在电压 U 处的电流（双对数插值） */
function fig6(U: number) {
  const pts = FIG6_DC
  if (U <= pts[0][0]) return Infinity
  for (let k = 1; k < pts.length; k++) {
    const [u1, i1] = pts[k - 1]
    const [u2, i2] = pts[k]
    if (U <= u2) return Math.exp(Math.log(i1) + (Math.log(U / u1) / Math.log(u2 / u1)) * Math.log(i2 / i1))
  }
  return pts[pts.length - 1][1]
}

/** 直流安全工作区的边界电流：最大电流、80 W 发热限、图 6 直流线（二次击穿）三者取最小；U_CEO 以上为 0 */
export function dcLimit(U: number) {
  if (U >= U_CEO_DS) return 0
  return Math.min(IC_MAX, P_THERMAL / U, fig6(U))
}

/** 某一电压下限制直流边界的是哪一条边 */
export function soaLimit(U: number): SoaLimit {
  if (U >= U_CEO_DS) return 'uceo'
  const i = dcLimit(U)
  if (i >= IC_MAX - 1e-9) return 'wire'
  return P_THERMAL / U <= fig6(U) ? 'thermal' : 'sb'
}

/** 直流边界上各段的分界电压（V）：电流上限 → 发热限 → 二次击穿限 */
export const DC_EDGES = (() => {
  const wire = P_THERMAL / IC_MAX
  let lo = 20
  let hi = 100
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2
    if (P_THERMAL / mid <= fig6(mid)) lo = mid
    else hi = mid
  }
  return { wire, thermal: (lo + hi) / 2 }
})()

// ───────────── 反偏安全工作区（图 7：T_C ≤ 100 °C，增益 ≥ 4，L_C = 500 µH）─────────────

export type Vbeoff = 0 | 2 | 5

/** 三条边界（U_BE(off) = 0、−2、−5 V）；8 A 平台到 325 V 是三者共有的 */
export const RBSOA: Record<Vbeoff, Pts> = {
  0: [[0, 8], [325, 8], [340, 6.75], [350, 6.05], [360, 5.5], [375, 4.88], [390, 4.22], [400, 3.88], [425, 2.84], [450, 1.91], [475, 0.95], [500, 0]],
  2: [[0, 8], [325, 8], [340, 7.33], [350, 6.94], [360, 6.5], [375, 5.9], [400, 5.2], [425, 4.58], [450, 4.1], [500, 3.22], [550, 2.33], [600, 1.66], [650, 1.0], [700, 0.35], [700, 0]],
  5: [[0, 8], [325, 8], [340, 7.5], [350, 7.3], [375, 6.65], [400, 6.1], [425, 5.65], [450, 5.3], [500, 4.7], [550, 4.06], [600, 3.43], [650, 2.81], [700, 2.2], [700, 0]],
}

/** 反偏安全工作区在电压 U 处的电流上限（线性插值；超出最高电压为 0） */
export function rbsoaCurrent(v: Vbeoff, U: number) {
  const pts = RBSOA[v]
  if (U > pts[pts.length - 1][0]) return 0
  for (let k = 1; k < pts.length; k++) {
    const [u1, i1] = pts[k - 1]
    const [u2, i2] = pts[k]
    if (U <= u2) return u2 === u1 ? Math.max(i1, i2) : i1 + ((U - u1) / (u2 - u1)) * (i2 - i1)
  }
  return 0
}

// ───────────── 关断轨迹 ─────────────

export type LoadKind = 'res' | 'ind' | 'snub'

/**
 * 关断轨迹（U_CE, I_C），从导通点走到截止点：
 *  - res：2.4 的电阻负载（U_CC 125 V、25 Ω），沿负载线；
 *  - ind：感性负载（钳位电压 Uc），电流不变、电压先升到钳位，再电流下降；
 *  - snub：感性负载 + RC 缓冲：电流按线性下降，减少的部分给电容充电，U_CE = I₀t²/(2Ct_f)，
 *    取电流降完时电压升到钳位电压的 0.4 倍（示意），之后电感电流继续给电容充电到钳位
 */
export function trajectory(kind: LoadKind, I0: number, Uc: number, Usat = 0.6): Pts {
  const pts: Pts = []
  if (kind === 'res') {
    const R = SW.RL
    const Ics = (SW.UCC - Usat) / R
    for (let k = 0; k <= 40; k++) {
      const I = Ics * (1 - k / 40)
      pts.push([SW.UCC - I * R, I])
    }
    return pts
  }
  if (kind === 'ind') return [[Usat, I0], [Uc, I0], [Uc, 0]]
  const U1 = 0.4 * Uc
  for (let k = 0; k <= 40; k++) {
    const s = k / 40
    pts.push([Usat + (U1 - Usat) * s * s, I0 * (1 - s)])
  }
  pts.push([Uc, 0])
  return pts
}

/**
 * 关断以后（电流为零）的截止阻断上限：基极短路（U_BE(off) = 0）按手册的 U_CES = 700 V；
 * 基极反偏时手册没有单列 U_CEV，反偏时耐压不低于基极短路，也取 700 V 作为演示的上限
 */
const U_BLOCK_DS = 700

/**
 * 关断轨迹的两项检查：关断段（电流不为零）是否在反偏安全工作区（图 7）以内；
 * 电流降到零以后的截止阻断是否不超过 U_BLOCK_DS
 */
export function rbsoaCheck(pts: Pts, v: Vbeoff) {
  const on = pts.filter(([, I]) => I >= 1e-6)
  const off = pts.filter(([, I]) => I < 1e-6)
  return {
    turnOff: on.every(([U, I]) => I <= rbsoaCurrent(v, U) + 1e-9),
    block: off.every(([U]) => U <= U_BLOCK_DS),
  }
}

/** 两项都通过才算安全 */
export function insideRbsoa(pts: Pts, v: Vbeoff) {
  const c = rbsoaCheck(pts, v)
  return c.turnOff && c.block
}

// ───────────── 二次击穿：一排发射极条的热正反馈（示意模型）─────────────

/**
 * 示意模型的参数：N 条发射极，各自的温度 T_k（比管壳高多少，°C）与电流 I_k。
 *  - 电流分配：I_k ∝ exp[(a·T_k − I_k R_E)/U_T]，a = 2 mV/°C（U_BE 的温度系数），R_E 为每条的镇流电阻；
 *  - 温度：C dT_k/dt = U·I_k − T_k/R_v（到管壳的热阻 R_v）。各条只通过共用的基极电位（分电流）相互影响，
 *    不计相邻条的热耦合：这样各条相对平均温度的偏差不论什么形状，回路增益都相同，G 是精确的线性判据
 *    （九条一起升温不改变电流分配，只按热时间常数消退）；
 *  - 总功率 P 固定，电压 U 越高电流越小。热时间常数压缩到可见的快慢（舞台秒）。
 * 两个参数是按 MJE13007 挑的：R_v = 9 × 1.56 K/W（9 条并联正好是手册的 R_th(j-c)）；
 * R_E 让均匀分布的失稳边界（sbLimit）与手册图 6 的二次击穿段大致重合。所以对上手册不是预言，
 * 只说明那条线的形状可以用"热正反馈 + 镇流电阻"解释
 */
export const SB = {
  N: 9,
  /** 总功率（W） */
  P: 40,
  a: 2e-3,
  UT: 0.0257,
  /** 每条到管壳的热阻（K/W）、热容（J/K，舞台：时间常数 R_v·C 约 0.5 s） */
  Rv: 9 * 1.56,
  C: 0.035,
  /** 镇流电阻（Ω，每条；9 条并联约 0.16 Ω） */
  RE: 1.4,
  /** 中间那条的初始扰动（°C） */
  kick: 2,
  /** 热点比管壳高出这么多（°C，管壳 25 °C 时结温 200 °C）算损坏 */
  Tfail: 175,
}

export interface SbState {
  T: number[]
  I: number[]
  failed: boolean
}

export function sbInit(): SbState {
  const T = Array.from({ length: SB.N }, (_, k) => (k === (SB.N - 1) / 2 ? SB.kick : 0))
  return { T, I: Array(SB.N).fill(0), failed: false }
}

/** 朗伯 W 函数（主支，x ≥ 0）：w·e^w = x，哈雷迭代 */
function lambertW(x: number) {
  if (x <= 0) return 0
  let w = x < 1 ? x : Math.log(x) - Math.log(Math.max(1e-12, Math.log(x) + 1e-12))
  if (!(w > 0)) w = x < 1 ? x : Math.log(1 + x)
  for (let k = 0; k < 40; k++) {
    const e = Math.exp(w)
    const f = w * e - x
    const d = e * (w + 1) - ((w + 2) * f) / (2 * w + 2)
    const nw = w - f / d
    if (Math.abs(nw - w) < 1e-13 * Math.max(1, Math.abs(w))) return nw
    w = nw
  }
  return w
}

/**
 * 由温度分电流（含镇流电阻）。所有发射极条接在同一个基极电位上，第 k 条满足
 *   ln I_k + I_k R_E/U_T = c + a·T_k/U_T（c 为共同的基极电位项）
 * 左边对 I_k 单调增，给定 c 可用朗伯 W 函数直接解出：I_k = (U_T/R_E)·W[(R_E/U_T)·e^{c + aT_k/U_T}]；
 * 再二分 c，使 Σ I_k 等于总电流
 */
function sbShare(T: number[], U: number, ballast: boolean) {
  const Itot = SB.P / U
  const r = ballast ? SB.RE / SB.UT : 0
  const s = T.map((t) => (SB.a * t) / SB.UT)
  const smax = Math.max(...s)
  const cur = (c: number) => s.map((sk) => (r > 0 ? lambertW(r * Math.exp(c + sk)) / r : Math.exp(c + sk)))
  const sum = (c: number) => cur(c).reduce((x, y) => x + y, 0)
  // c 的范围：Σ 在 c → −∞ 时趋于 0、单调增；上界取使最热一条单独就超过总电流的值
  let lo = Math.log(Itot / SB.N) - smax - 40
  let hi = Math.log(Itot) - smax + r * Itot + 5
  for (let k = 0; k < 90; k++) {
    const mid = (lo + hi) / 2
    if (sum(mid) > Itot) hi = mid
    else lo = mid
  }
  return cur((lo + hi) / 2)
}

/** 某组温度下电流分配方程的残差（各条 ln I_k + I_k R_E/U_T − aT_k/U_T 应相等）：测试用 */
export function sbResidual(T: number[], U: number, ballast: boolean) {
  const I = sbShare(T, U, ballast)
  const r = ballast ? SB.RE / SB.UT : 0
  const v = I.map((x, k) => Math.log(x) + x * r - (SB.a * T[k]) / SB.UT)
  return { spread: Math.max(...v) - Math.min(...v), sum: I.reduce((x, y) => x + y, 0) / (SB.P / U) }
}

/** 推进 dt（舞台秒） */
export function sbStep(s: SbState, U: number, ballast: boolean, dt: number) {
  if (s.failed) return
  const sub = Math.max(1, Math.ceil(dt / 0.01))
  const h = dt / sub
  for (let n = 0; n < sub; n++) {
    s.I = sbShare(s.T, U, ballast)
    const T = s.T
    const next = T.map((t, k) => t + ((U * s.I[k] - t / SB.Rv) / SB.C) * h)
    s.T = next
    if (Math.max(...next) > SB.Tfail) {
      s.failed = true
      return
    }
  }
}

/** 均匀分布时每条的温升（°C） */
export const SB_UNIFORM = (SB.P / SB.N) * SB.Rv

/**
 * 均匀分布的线性稳定性。一条比平均热 δT（总电流不变，它多分到的就是别处少分的）：
 * 它分到的电流多 δI = I_k·a·δT/(U_T + I_k R_E)，多发热 U·δI，温度再升 R_v·U·δI。
 * 绕一圈的放大倍数就是回路增益 G，G > 1 时扰动越滚越大。没有热耦合，相对平均的偏差不论什么形状 G 都相同
 */
/** 均匀分布时每条的电流（A）与回路增益 */
export function sbLoop(U: number, ballast: boolean, P = SB.P) {
  const Ik = P / SB.N / U
  const RE = ballast ? SB.RE : 0
  const dI = (Ik * SB.a) / (SB.UT + Ik * RE)
  return { Ik, dropRE: Ik * RE, dI, dP: U * dI, G: SB.Rv * U * dI }
}

/**
 * 失稳边界（G = 1）上的电流（A）：G = a·R_v·(P/N)/(U_T + P·R_E/(N·U))，解出
 *   P = N·U_T/(a·R_v − R_E/U)；U ≤ R_E/(a·R_v) 时镇流电阻总能稳住，返回 Infinity
 */
export function sbLimit(U: number, ballast: boolean) {
  const RE = ballast ? SB.RE : 0
  const den = SB.a * SB.Rv - RE / U
  return den > 0 ? (SB.N * SB.UT) / den / U : Infinity
}

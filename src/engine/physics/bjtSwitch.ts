// 示例功率 BJT 的开关过程（2.4）：电阻负载 + 基极电流驱动，电荷控制模型。
//
// 电路与 MJE13007 手册的电阻负载测试相同：U_CC = 125 V、R_L = 25 Ω（I_C ≈ 5 A），基极电流 I_B1（开通）/ I_B2（关断）。
// 模型：
//  - 状态量只有一个：从基极送进器件的总电荷 Q。它分成四份，都是"这一时刻的工作点"的函数（准静态）：
//      发射结耗尽层电荷 Q_je(U_BE) + 集电结耗尽层电荷的减少量 + 基区的电子电荷 τ_F·I_T + N⁻ 区存储的空穴 Q_C。
//    工作点沿负载线 U_CE = U_CC − R_L·I_C 移动，由稳态模型（bjt.ts：Gummel–Poon + Kull）给出；Q 随 U_BE 单调增，可以反查。
//  - Q 是相对截止状态（U_BE = −U_off）、由基极送进的等效电荷。dQ/dt = i_B − I_B,rec：I_B,rec 是维持这个工作点
//    所需的复合电流（基区复合与反注入 + N⁻ 区复合），i_B 是器件基极端口的电流（开通 +I_B1；关断 −I_B2，U_BE 被拉到 −U_off 后为零；
//    贝克钳位导通时，驱动电流有一部分经钳位二极管流进集电极，i_B 相应减少，见 clampLine）。
//  - 集电结电容的充放电（密勒效应）、基区渡越都包含在 Q 里，不另加。
//  - 基区渡越时间 τ_F 是标定量（随电流增大，见 TAU_F）；存储时间则完全来自稳态模型算出的 N⁻ 存储电荷，没有另外标定。
import { EPS_SI, Q as QE } from './pn'
import { BJT, UT, pointAt, transport } from './bjt'

export const SW = {
  /** 集电极电源（V）、负载电阻（Ω） */
  UCC: 125,
  RL: 25,
  /** 关断时基极被拉到的反压（V）：手册测试电路用 1N5820 钳在 −4 V */
  Uoff: 4,
  /** 默认基极电流（A），同手册：I_B1 = I_B2 = 1 A */
  IB1: 1,
  IB2: 1,
  /** 导通持续时间（s）：与手册测试的脉宽相同（25 µs），存储电荷建立到稳态（τ_C 的 5 倍） */
  Ton: 25e-6,
  /** 积分的最长时间（s）：关断后最多再算 40 µs */
  Tmax: 65e-6,
  /** 关断后至少算多久（s）：画图的时间窗要用到 */
  Tshow: 3e-6,
}

/** 发射结耗尽层电容（零偏，F）与参数：与 MJE13007 图 5 的 C_ib（0.1 V 约 2.5 nF、10 V 约 1.3 nF）同一量级 */
const CJE0 = 2.5e-9
const PHI_E = 0.8
const M_E = 0.25
/** 集电结内建电势（V） */
const PHI_C = 0.7

/** 基区渡越时间（s）：小电流时 10 ns（对应手册 f_T ≈ 14 MHz），大电流时按 (I/1.9 A)² 变长（电流集边、基区展宽的等效，标定量：让 t_r、t_f 与手册同一量级） */
const TAU_F = (I: number) => 10e-9 * (1 + (Math.max(0, I) / 1.9) ** 2)

/** 发射结耗尽层里由基极送进的电荷（C，零偏为 0）；正偏超过 φ/2 后按线性外推（同 SPICE 的 FC = 0.5） */
function qje(U: number) {
  const k = CJE0 * PHI_E / (1 - M_E)
  const Uf = PHI_E / 2
  if (U <= Uf) return k * (1 - (1 - U / PHI_E) ** (1 - M_E))
  const C = CJE0 / (1 - Uf / PHI_E) ** M_E
  return k * (1 - (1 - Uf / PHI_E) ** (1 - M_E)) + C * (U - Uf)
}

/** 集电结在 N⁻ 一侧的耗尽层电荷（C，正值），U_CB 为反压 */
function qjc(Ucb: number) {
  return BJT.A * Math.sqrt(2 * EPS_SI * QE * BJT.NC * Math.max(0.02, Ucb + PHI_C))
}

/** 集电结电容（F），U_CB 为反压：与手册 C_ob 对照 */
export function cjc(Ucb: number) {
  return (BJT.A * Math.sqrt((EPS_SI * QE * BJT.NC) / (2 * Math.max(0.02, Ucb + PHI_C))))
}

/** 负载线上的一个工作点 */
export interface LinePoint {
  Ube: number
  Ic: number
  Uce: number
  /** 基极送进的总电荷（C） */
  Q: number
  /** 基区电子电荷、N⁻ 存储空穴（C） */
  QF: number
  QC: number
  /** 维持这一工作点所需的复合电流（A） */
  Irec: number
  /** N⁻ 两端的空穴浓度（cm⁻³） */
  p0: number
  pW: number
  /** 基极对 C'（N⁻ 靠基区一端）的电压（V）：为正时集电结在基区一侧正偏（饱和、准饱和） */
  Ubci: number
}

/**
 * 沿负载线取点（Q 单调增）：
 *  - 截止段按 U_BE 从 −U_off 到 0.5 V 取点（I_C ≈ 0，只有结电容在充电）；
 *  - 导通段按 U_CE 从 U_CC 往下取点，直到 U_BE = 1.0 V，低压一端取得密（饱和区里 U_CE 变一点、电荷变很多）
 */
function loadLine(UCC = SW.UCC, RL = SW.RL, nOff = 90, nOn = 360): LinePoint[] {
  const pts: LinePoint[] = []
  const Q0 = qjc(UCC)
  const make = (Ube: number, Ic: number, Uce: number, p: ReturnType<typeof pointAt> | null): LinePoint => {
    const Ubci = p ? p.Ubci : Ube - Uce
    const IT = p ? transport(Ube, p.Ubci) : 0
    const QF = TAU_F(IT) * IT
    const QC = p ? p.Qc : 0
    const Q = qje(Ube) + (Q0 - qjc(-Ubci)) + QF + QC
    const Irec = (BJT.IS / BJT.BF) * Math.expm1(Math.min(80, Ube / UT)) + QC / BJT.tauC
    return { Ube, Ic, Uce, Q, QF, QC, Irec, p0: p ? p.p0 : 0, pW: p ? p.pW : 0, Ubci }
  }
  /** 负载线上给定 U_BE 的工作点 */
  const onLine = (Ube: number) => {
    let lo = 0
    let hi = UCC
    for (let it = 0; it < 50; it++) {
      const mid = (lo + hi) / 2
      if (mid - UCC + RL * pointAt(Ube, mid).Ic > 0) hi = mid
      else lo = mid
    }
    return pointAt(Ube, (lo + hi) / 2)
  }
  const UB_ON = 0.5
  for (let k = 0; k < nOff; k++) {
    const Ube = -SW.Uoff + ((UB_ON + SW.Uoff) * k) / nOff
    pts.push(make(Ube, 0, UCC, null))
  }
  const start = onLine(UB_ON)
  const end = onLine(1.0)
  for (let k = 0; k <= nOn; k++) {
    const s = k / nOn
    const Uce = end.Uce + (start.Uce - end.Uce) * (1 - s) ** 3
    const Ic = (UCC - Uce) / RL
    // 由 I_C、U_CE 反求 U_BE（I_C 随 U_BE 单调增）
    let lo = 0.3
    let hi = 1.2
    for (let it = 0; it < 46; it++) {
      const mid = (lo + hi) / 2
      if (pointAt(mid, Uce).Ic < Ic) lo = mid
      else hi = mid
    }
    const p = pointAt((lo + hi) / 2, Uce)
    pts.push(make(p.Ube, p.Ic, Uce, p))
  }
  return pts
}

/** 按 Q 在负载线上插值（Q 单调增） */
function interp(L: LinePoint[], Q: number): LinePoint {
  if (Q <= L[0].Q) return L[0]
  const last = L[L.length - 1]
  if (Q >= last.Q) return last
  let lo = 0
  let hi = L.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (L[m].Q <= Q) lo = m
    else hi = m
  }
  const a = L[lo]
  const b = L[hi]
  const f = (Q - a.Q) / (b.Q - a.Q)
  const mix = (x: number, y: number) => x + (y - x) * f
  return { Ube: mix(a.Ube, b.Ube), Ic: mix(a.Ic, b.Ic), Uce: mix(a.Uce, b.Uce), Q, QF: mix(a.QF, b.QF), QC: mix(a.QC, b.QC), Irec: mix(a.Irec, b.Irec), p0: mix(a.p0, b.p0), pW: mix(a.pW, b.pW), Ubci: mix(a.Ubci, b.Ubci) }
}

/** 开关波形的一帧：器件此刻的状态 */
export interface SwFrame extends LinePoint {
  t: number
  /** 器件的基极电流（A）：没有钳位时就是驱动电流；贝克钳位导通时是驱动电流减去流进集电极的那部分 */
  ib: number
  /** 负载电流 (U_CC − U_CE)/R_L（A）：没有钳位时等于器件的集电极电流 Ic */
  iL: number
}

export interface SwResult {
  frames: SwFrame[]
  /** 导通结束时的负载电流（A），10 %、90 % 按它取 */
  Ics: number
  /** 关断开始的时刻（s） */
  tOff: number
  /**
   * 手册的四个开关时间（s），按负载电流 i_L 量（没有钳位时就是集电极电流）：t_d 开通指令到达到 0.1 I_CS；t_r 0.1 → 0.9 I_CS；
   * t_s 关断指令到降到 0.9 I_CS；t_f 0.9 → 0.1 I_CS。积分结束时还没降到 0.1 I_CS 的为 NaN
   */
  td: number
  tr: number
  ts: number
  tf: number
  /** 导通结束时的 U_CE（V）、送进的总电荷与 N⁻ 存储的空穴（C） */
  Usat: number
  Qon: number
  QCon: number
}

/**
 * 贝克钳位（基极串两只二极管、一只钳位二极管从驱动端接到集电极）：U_CE 不低于 U_BE + U_CLAMP。
 * 钳位导通时，器件的工作点在 U_CE = U_BE + U_CLAMP 这条线上，器件的集电极电流 = 负载电流 + 经钳位二极管流进来的电流。
 * 从负载线上"刚好钳住"的点（U_CE − U_BE 恰为 U_CLAMP，相邻两点间插值）起，按器件集电极电流往上取点（Q 单调增）
 */
const U_CLAMP = 0.7
function clampLine(line: LinePoint[], UCC = SW.UCC): LinePoint[] {
  const k = line.findIndex((p) => p.Ic > 0 && p.Uce <= p.Ube + U_CLAMP)
  const b = line[Math.max(1, k)]
  const a = line[Math.max(0, k - 1)]
  const ga = a.Uce - a.Ube - U_CLAMP
  const gb = b.Uce - b.Ube - U_CLAMP
  const f = ga === gb ? 1 : ga / (ga - gb)
  const mix = (x: number, y: number) => x + (y - x) * f
  const entry: LinePoint = { Ube: mix(a.Ube, b.Ube), Ic: mix(a.Ic, b.Ic), Uce: mix(a.Uce, b.Uce), Q: mix(a.Q, b.Q), QF: mix(a.QF, b.QF), QC: mix(a.QC, b.QC), Irec: mix(a.Irec, b.Irec), p0: mix(a.p0, b.p0), pW: mix(a.pW, b.pW), Ubci: mix(a.Ubci, b.Ubci) }
  const Q0 = qjc(UCC)
  const pts: LinePoint[] = [entry]
  for (let j = 1; j <= 120; j++) {
    const Ic = entry.Ic + (3 * j) / 120
    let lo = entry.Ube - 0.05
    let hi = 1.3
    for (let it = 0; it < 46; it++) {
      const mid = (lo + hi) / 2
      if (pointAt(mid, mid + U_CLAMP).Ic < Ic) lo = mid
      else hi = mid
    }
    const Ube = (lo + hi) / 2
    const p = pointAt(Ube, Ube + U_CLAMP)
    const IT = transport(Ube, p.Ubci)
    const QF = TAU_F(IT) * IT
    const Q = qje(Ube) + (Q0 - qjc(-p.Ubci)) + QF + p.Qc
    const Irec = (BJT.IS / BJT.BF) * Math.expm1(Math.min(80, Ube / UT)) + p.Qc / BJT.tauC
    pts.push({ Ube, Ic: p.Ic, Uce: p.Uce, Q, QF, QC: p.Qc, Irec, p0: p.p0, pW: p.pW, Ubci: p.Ubci })
  }
  return pts
}

/**
 * 一次完整的开通 + 关断。I_B1、I_B2 为驱动的基极电流（A）；baker：贝克钳位；dt 为积分步长（s）。
 * 关断后至少算 3 µs，并一直算到负载电流降到 0.1 I_CS 以下再多 0.5 µs（最多 SW.Tmax）。
 * 贝克钳位：关断指令一到，钳位二极管截止，器件电流立刻降到负载电流。钳位导通时为维持那部分分流而多存的电荷
 * （总电荷比负载线上"刚好钳住"的点多出的 ΔQ）不会瞬间消失：先由反向基极电流（加复合）把它抽走，
 * 这期间工作点停在负载线上刚好钳住的那一点（U_CE 连续，示意）；抽完以后再沿负载线继续关断。
 * 准静态模型没有载流子输运的时间，若把电荷直接按负载线重新分配，U_CE 和 N⁻ 的空穴分布会在一个采样点内跳变
 */
export function switching(IB1 = SW.IB1, IB2 = SW.IB2, baker = false, line = LINE, dt = 2e-9): SwResult {
  const tOff = SW.Ton
  const frames: SwFrame[] = []
  const cl = baker ? CLAMP : null
  const Qoff = line[0].Q
  let Q = Qoff
  const drive = (t: number, q: number) => {
    if (t < tOff) return IB1
    // 关断：抽出 I_B2，直到 U_BE 被拉到 −U_off（Q 回到截止时的值）
    return q > Qoff + 1e-12 ? -IB2 : 0
  }
  /** 此刻的状态：钳位二极管导通（驱动为正、电荷超过钳位点）时在钳位线上，否则在负载线上 */
  const state = (t: number, q: number) => {
    const d = drive(t, q)
    if (cl && d > 0 && q > cl[0].Q) {
      const p = interp(cl, q)
      const iL = (SW.UCC - p.Uce) / SW.RL
      return { p, ib: d - (p.Ic - iL), iL, clamped: true }
    }
    const p = interp(line, q)
    return { p, ib: d, iL: p.Ic, clamped: false }
  }
  const rate = (t: number, q: number) => {
    const s = state(t, q)
    return s.ib - (s.ib === 0 && q <= Qoff + 1e-12 ? 0 : s.p.Irec)
  }
  const every = 5
  let Ics = 0
  let below = -1
  let wasClamped = false
  /** 关断时钳位多存、还没抽完的电荷（C），及其中基区电子、N⁻ 空穴各占的比例（读数按比例分摊） */
  let extra = 0
  let fF = 0
  let fC = 0
  for (let k = 0, t = 0; t <= SW.Tmax; k++, t += dt) {
    if (cl && t >= tOff && wasClamped) {
      const was = interp(cl, Q)
      extra = Math.max(0, Q - cl[0].Q)
      if (extra > 0) {
        fF = Math.max(0, was.QF - cl[0].QF) / extra
        fC = Math.max(0, was.QC - cl[0].QC) / extra
      }
      Q = Math.min(Q, cl[0].Q)
      wasClamped = false
    }
    if (k % every === 0) {
      const s = state(t, Q)
      frames.push({ ...s.p, Q: s.p.Q + extra, QF: s.p.QF + extra * fF, QC: s.p.QC + extra * fC, t, ib: s.ib, iL: s.iL })
      if (t < tOff) Ics = s.iL
      else if (below < 0 && s.iL < 0.1 * Ics) below = t
      if (below >= 0 && t > Math.max(below + 0.5e-6, tOff + SW.Tshow)) break
    }
    if (extra > 0) {
      // 先抽多存的电荷：基极电流与复合一起把它减少，工作点不动
      const s = state(t, Q)
      extra = Math.max(0, extra + (s.ib - s.p.Irec) * dt)
      continue
    }
    // 二阶龙格–库塔
    const k1 = rate(t, Q)
    const k2 = rate(t + dt, Q + k1 * dt)
    Q = Math.max(Qoff, Q + ((k1 + k2) / 2) * dt)
    if (cl && t < tOff) wasClamped = state(t, Q).clamped
  }
  // 时间都按负载电流量（没有钳位时就是集电极电流；钳位导通时集电极电流还多出分流）
  const cross = (from: number, level: number, rising: boolean) => {
    for (let k = 1; k < frames.length; k++) {
      const a = frames[k - 1]
      const b = frames[k]
      if (b.t < from || a.t < from) continue
      if (rising ? a.iL < level && b.iL >= level : a.iL > level && b.iL <= level) return a.t + ((level - a.iL) / (b.iL - a.iL)) * (b.t - a.t)
    }
    return NaN
  }
  const t10 = cross(0, 0.1 * Ics, true)
  const t90 = cross(0, 0.9 * Ics, true)
  const s90 = cross(tOff, 0.9 * Ics, false)
  const s10 = cross(tOff, 0.1 * Ics, false)
  const last = frames.filter((f) => f.t < tOff).pop()!
  return { frames, Ics, tOff, td: t10, tr: t90 - t10, ts: s90 - tOff, tf: s10 - s90, Usat: last.Uce, Qon: last.Q - Qoff, QCon: last.QC }
}

/** 默认电路的负载线与贝克钳位线（模块加载时算一次） */
export const LINE = loadLine()
const CLAMP = clampLine(LINE)

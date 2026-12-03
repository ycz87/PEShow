// 2.6 达林顿的估算：输出管 T2 用示例功率 BJT 的模型，驱动管 T1 用同一模型、芯片面积为 1/3
// （同一电流下它的电流密度是 T2 的 3 倍，所以 T1 的电流按 3 倍换算到示例器件）。
//  - 增益估算（darlington）：两管的 β 都取各自电流下 U_CE = 5 V 时的 h_FE（不是同一电路里联立的工作点），算所需的基极电流与总增益；
//  - 饱和导通（darlingtonSat）：给定外部基极电流，联立两只管子的工作点：I_B2 = I_E1、U_CE = U_CE1 + U_BE2。
import { gainAt, uceAt } from '../../engine/physics/bjt'

const AREA1 = 1 / 3
const beta = (I: number, area = 1) => gainAt(Math.max(1e-3, I / area), 5).hFE

export interface DarlingtonPoint {
  Ic: number
  /** 各支路电流（A） */
  Ib: number
  Ic1: number
  Ic2: number
  /** T1 的发射极电流 = T2 的基极电流 */
  Ib2: number
  beta1: number
  beta2: number
  /** 总电流增益 */
  gain: number
}

/** 总集电极电流 I_C 时各支路的电流与总增益（按 5 V 时的 h_FE 估算） */
export function darlington(Ic: number): DarlingtonPoint {
  let Ic2 = Ic * 0.9
  let Ic1 = Ic - Ic2
  let b1 = beta(Ic1, AREA1)
  let b2 = beta(Ic2)
  for (let k = 0; k < 30; k++) {
    b2 = beta(Ic2)
    const Ib2 = Ic2 / b2
    b1 = beta(Ic1, AREA1)
    Ic1 = (Ib2 * b1) / (b1 + 1)
    Ic2 = Ic - Ic1
  }
  const Ib2 = Ic2 / b2
  const Ib = Ic1 / b1
  return { Ic, Ib, Ic1, Ic2, Ib2, beta1: b1, beta2: b2, gain: Ic / Ib }
}

/** 达林顿饱和导通时的强制增益：I_B = I_C/FORCED_D（达林顿手册常在 I_C/I_B = 100–250 下给饱和压降） */
export const FORCED_D = 100

/**
 * 饱和导通的工作点：外部基极电流 I_B = I_C/FORCED_D。未知数是 T1 的集电极电流 I_C1：
 *   T2 的基极电流 I_B2 = I_C1 + I_B（T1 的发射极电流），集电极电流 I_C2 = I_C − I_C1 → T2 的 U_CE2、U_BE2；
 *   T1 的基极电流 I_B、集电极电流 I_C1 → U_CE1。
 * 两只管子的集电极接在一起：U_CE2 = U_CE1 + U_BE2。I_C1 越大，T2 越饱和（U_CE2 降）、T1 越不饱和（U_CE1 升），二分求解
 */
export function darlingtonSat(Ic: number) {
  const Ib = Ic / FORCED_D
  const mis = (Ic1: number) => {
    const t1 = uceAt(Ic1 / AREA1, Ib / AREA1)
    if (!t1) return { f: -Infinity, t1: null, t2: null }
    const t2 = uceAt(Ic - Ic1, Ic1 + Ib)
    if (!t2) return { f: Infinity, t1, t2: null }
    return { f: t2.Uce - (t1.Uce + t2.Ube), t1, t2 }
  }
  let lo = 1e-4 * Ic
  let hi = 0.6 * Ic
  for (let k = 0; k < 44; k++) {
    const mid = (lo + hi) / 2
    if (mis(mid).f > 0) lo = mid
    else hi = mid
  }
  const r = mis((lo + hi) / 2)
  if (!r.t1 || !r.t2) return null
  return { Ib, Ic1: (lo + hi) / 2, Uce1: r.t1.Uce, Ube2: r.t2.Ube, Usat: r.t2.Uce }
}

/** 单管：放大区所需基极电流与强制增益 5 时的饱和压降 */
export function single(Ic: number) {
  const b = beta(Ic)
  return { Ib: Ic / b, beta: b, Usat: uceAt(Ic, Ic / 5)?.Uce ?? NaN }
}

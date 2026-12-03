// 示例功率 BJT（第 2 章）的稳态模型：理想化的高压 NPN，N⁺ 发射区 / P 基区 / N⁻ 集电区 / N⁺ 衬底。
// 等级参照 onsemi MJE13007（U_CES 700 V、U_CEO 400 V、I_C 8 A，TO-220），参数见讲解稿 A.2。
//
// 模型（页面「示意说明」同步）：
//  - 本征晶体管：Gummel–Poon 的简化形式。I_T = I_S(e^{U_BE/U_T} − e^{U_BC'/U_T})/q_b，
//    q_b = [1 + √(1 + 4I_S e^{U_BE/U_T}/I_KF)]/2 是基区大注入（I_KF 为拐点电流）。不计厄利效应、基极电阻、发射极电阻。
//  - N⁻ 集电区：Kull 模型（Kull 等，IEEE TED 1985；VBIC 的准饱和部分同一形式）。C' 是基区与 N⁻ 交界处的"内部集电极"。
//    N⁻ 里空穴电流为零（空穴只被注入、存着、复合），电子漂移 + 扩散，准中性、迁移率为常数，解析积分得
//      I_epi = [U_BC' − U_BCx + U_T(K_i − K_x − ln((1 + K_i)/(1 + K_x)))]/R_C,  K = √(1 + γe^{U/U_T}), γ = 4n_i²/N_C²
//    其中 U_BC'、U_BCx 是基极对 N⁻ 两端的电压，R_C 是 N⁻ 的欧姆电阻。两端的空穴浓度 p = N_C(K − 1)/2：
//    K ≈ 1 时 N⁻ 没有空穴、就是电阻 R_C（放大区）；基极对 C' 正偏时空穴注入 N⁻，电阻被"电导调制"（准饱和、饱和）。
//  - N⁻ 存储的空穴电荷 Q_C = q·A·∫p dx = Q_C0·U_T(K_i² − K_x²)/(I·R_C)（同一积分的结果，Q_C0 = qAW N_C/4），
//    它按大注入寿命 τ_C 复合，要由基极电流补上：I_B = I_S/β_F·(e^{U_BE/U_T} − 1) + Q_C/τ_C。
//  - 速度饱和、Kirk 效应（大电流时 N⁻ 的空间电荷改变电场）不计：示例额定电流下 J ≈ 130 A/cm²，小于 qN_C v_sat ≈ 480 A/cm²。
//  - 串联电阻 R_S（引线、键合线、金属化、N⁺ 衬底与电流集边的等效，标定量）加在 C、E 之间。
//  - 阻断：耗尽层近似 + Baliga 平行平面击穿经验式；倍增因子 M = 1/[1 − (U/U_CBO)^n]（Miller，n = 6，同第 1 章；阻断曲线见 staticData.ts）。
// 参数按 MJE13007 手册（Rev. 10，2025-04）的典型曲线标定：图 4 的 h_FE（U_CE = 5 V）、图 2 的 U_CE(sat)（I_C/I_B = 5）。
// 面积 A 是标定量；用它按耗尽层近似算出的集电结电容（10 V 约 90 pF、100 V 约 30 pF）与手册图 5 的 C_ob 一致，可作旁证。
import { K_B, Q, kelvin, niSi } from './pn'
import { bvParallel, munDoped, wAtBV } from './pin'

export const BJT = {
  /** N⁻ 集电区掺杂（cm⁻³）与厚度（cm） */
  NC: 3e14,
  WC: 60e-4,
  /** 芯片面积（cm²），集电区电流流过的截面（约 2.5 mm × 2.5 mm） */
  A: 0.06,
  /** 额定集电极电流（A） */
  IC: 8,
  /** 饱和电流（A）、正向电流增益（小电流时）、大注入拐点电流（A） */
  IS: 1.6e-13,
  BF: 23.5,
  IKF: 15,
  /** N⁻ 区的大注入寿命（s），存储电荷的复合 */
  tauC: 5e-6,
  /** C、E 之间的串联电阻（Ω，标定量） */
  RS: 0.1,
  /** 倍增因子的 Miller 指数 */
  nM: 6,
}

const TK = kelvin(25)
export const UT = K_B * TK
const NI = niSi(TK)
/** γ = 4n_i²/N_C² */
const GAMMA = (4 * NI * NI) / (BJT.NC * BJT.NC)
/** N⁻ 区的迁移率（低掺杂、25 °C）与欧姆电阻（Ω） */
export const MU_C = munDoped(BJT.NC)
export const R_C = BJT.WC / (Q * MU_C * BJT.NC * BJT.A)
/** 存储电荷的标度 Q_C0 = qAW N_C/4（C） */
const QC0 = (Q * BJT.A * BJT.WC * BJT.NC) / 4

/** 集电结的平行平面击穿电压（发射极开路，V），约 740 V */
export const U_CBO = bvParallel(BJT.NC)
/** 击穿时的耗尽层宽度（cm）：N⁻ 要比它厚，才是非穿通型 */
export const W_AT_BV = wAtBV(BJT.NC)

const exp = (U: number) => Math.exp(Math.min(80, U / UT))
const kOf = (U: number) => Math.sqrt(1 + GAMMA * exp(U))

/** N⁻ 一端的空穴浓度（cm⁻³）：基极对该处的电压 U 越正，注入越多 */
const holesAt = (U: number) => (BJT.NC * (kOf(U) - 1)) / 2

/** Kull：流过 N⁻ 的电子电流（A，由集电极流向 C'） */
export function epiCurrent(Ui: number, Ux: number) {
  const Ki = kOf(Ui)
  const Kx = kOf(Ux)
  return (Ui - Ux + UT * (Ki - Kx - Math.log((1 + Ki) / (1 + Kx)))) / R_C
}

/** N⁻ 存储的空穴电荷（C） */
export function epiCharge(Ui: number, Ux: number, I: number) {
  const Ki = kOf(Ui)
  const Kx = kOf(Ux)
  const IR = I * R_C
  // 电流很小时用两端浓度的线性平均（0/0 的极限）
  if (Math.abs(IR) < 1e-3 * UT * Math.max(1, Ki - Kx)) return QC0 * (Ki + Kx - 2)
  return Math.max(0, (QC0 * UT * (Ki * Ki - Kx * Kx)) / IR)
}

/** 本征晶体管的传输电流（A） */
export function transport(Ube: number, Ubci: number) {
  const x = BJT.IS * exp(Ube)
  const qb = (1 + Math.sqrt(1 + (4 * x) / BJT.IKF)) / 2
  return (BJT.IS * (exp(Ube) - exp(Ubci))) / qb
}

function bisect(f: (x: number) => number, lo: number, hi: number, n = 50) {
  let flo = f(lo)
  for (let k = 0; k < n; k++) {
    const mid = (lo + hi) / 2
    const fm = f(mid)
    if (fm === 0) return mid
    if (fm > 0 === flo > 0) {
      lo = mid
      flo = fm
    } else hi = mid
  }
  return (lo + hi) / 2
}

/** 某一工作点的全部内部量 */
export interface BjtPoint {
  Ube: number
  Uce: number
  /** 基极对 C'（N⁻ 靠基区一端）、对 N⁻ 靠衬底一端的电压 */
  Ubci: number
  Ubcx: number
  Ic: number
  Ib: number
  /** N⁻ 两端的空穴浓度（cm⁻³）与存储电荷（C） */
  p0: number
  pW: number
  Qc: number
  /** 本征晶体管 C'E 两端的电压、N⁻ 上的压降 */
  Ucie: number
  Uepi: number
}

/**
 * 给定 U_BE、U_CE（端电压）：解出 C' 的电压，使本征晶体管的电流等于流过 N⁻ 的电流，得到各电流。
 * 串联电阻上的压降 I_C·R_S 从 U_CE 里扣掉；f(U_BC') = I_T − I_epi 随 U_BC' 单调减，二分即可
 */
export function pointAt(Ube: number, Uce: number): BjtPoint {
  const uxOf = (I: number) => Ube - (Uce - I * BJT.RS)
  const Ubci = bisect((Ui) => {
    const I = transport(Ube, Ui)
    return I - epiCurrent(Ui, uxOf(I))
  }, Ube - Uce - 50, Ube + 0.4, 52)
  const Ic = transport(Ube, Ubci)
  return finish(Ube, Ubci, uxOf(Ic), Ic, Uce)
}

/** 由 U_BE、U_BC'、U_BCx 与 I_C 补全工作点（存储电荷、基极电流、两端空穴） */
function finish(Ube: number, Ubci: number, Ux: number, Ic: number, Uce: number): BjtPoint {
  const Qc = epiCharge(Ubci, Ux, Ic)
  const Ib = (BJT.IS / BJT.BF) * (exp(Ube) - 1) + Qc / BJT.tauC
  return { Ube, Uce, Ubci, Ubcx: Ux, Ic, Ib, p0: holesAt(Ubci), pW: holesAt(Ux), Qc, Ucie: Ube - Ubci, Uepi: Ubci - Ux }
}

/** 给定基极电流 I_B（A）与 U_CE（V）的工作点（输出特性） */
export function pointIb(Ib: number, Uce: number): BjtPoint {
  const Ube = bisect((U) => pointAt(U, Uce).Ib - Ib, 0.2, 1.6, 44)
  return pointAt(Ube, Uce)
}

/**
 * 给定 I_C 与 C' 的电压 U_BC'，直接解出整个工作点：U_BE 由 I_T(U_BE, U_BC') = I_C 定，
 * U_BCx 由 I_epi(U_BC', U_BCx) = I_C 定（I_epi 随 U_BCx 单调减）；N⁻ 的电流达不到 I_C 时返回 null
 */
function pointIcUi(Ic: number, Ubci: number): BjtPoint | null {
  if (transport(1.6, Ubci) < Ic || epiCurrent(Ubci, Ubci + 2) > Ic) return null
  const Ube = bisect((U) => transport(U, Ubci) - Ic, Math.max(0.2, Ubci), 1.6, 46)
  const Ux = bisect((U) => epiCurrent(Ubci, U) - Ic, Ubci - 2000, Ubci + 2, 52)
  return finish(Ube, Ubci, Ux, Ic, Ube - Ux + Ic * BJT.RS)
}

/** 给定集电极电流 I_C（A）与基极电流 I_B（A）：U_CE 是多少（饱和压降等）。这个 I_B 撑不起 I_C 时返回 null */
export function uceAt(Ic: number, Ib: number): BjtPoint | null {
  // I_B 随 U_BC' 单调增（越饱和，存储电荷越多）；先看放大区边缘（U_BC' = 0）够不够
  const edge = pointIcUi(Ic, 0)
  if (!edge || edge.Ib > Ib) return null
  const Ui = bisect((U) => (pointIcUi(Ic, U)?.Ib ?? Infinity) - Ib, 0, 1.1, 40)
  return pointIcUi(Ic, Ui)
}

/** 给定 I_C 与 U_CE：所需的基极电流与直流电流增益 h_FE = I_C/I_B */
export function gainAt(Ic: number, Uce: number) {
  const Ube = bisect((U) => pointAt(U, Uce).Ic - Ic, 0.2, 1.6, 44)
  const p = pointAt(Ube, Uce)
  return { ...p, hFE: p.Ic / p.Ib }
}

/**
 * 只计基区大注入（韦伯斯特效应）时的电流增益：放大区里 I_C = I_S e^{U_BE/U_T}/q_b，
 * 由 q_b 的式子可得 q_b = 1 + I_C/I_KF，于是 h_FE = β_F/q_b = β_F/(1 + I_C/I_KF)。
 * 它就是 N⁻ 没有电阻（不进入准饱和）时的 h_FE；与 gainAt 的差别来自准饱和
 */
export const websterGain = (Ic: number) => BJT.BF / (1 + Ic / BJT.IKF)

/** 放大区与准饱和区的分界：本征晶体管刚好不饱和（U_BC' = 0）时的 U_CE */
export function quasiEdge(Ic: number) {
  return pointIcUi(Ic, 0)?.Uce ?? NaN
}

/** N⁻ 靠衬底一端的空穴浓度等于 N_C 时，基极对该处的电压（V）：K = 3 */
const U_FLOOD = UT * Math.log(8 / GAMMA)

/** 准饱和与饱和的分界：N⁻ 靠衬底一端也被淹没（空穴浓度 = N_C）时的 U_CE */
export function satEdge(Ic: number) {
  const Ui = bisect((U) => epiCurrent(U, U_FLOOD) - Ic, U_FLOOD, U_FLOOD + 0.6, 50)
  const Ube = bisect((U) => transport(U, Ui) - Ic, Math.max(0.2, Ui), 1.6, 46)
  return Ube - U_FLOOD + Ic * BJT.RS
}


// ───────────── 阻断：基极接法不同，耐压不同 ─────────────

/** 小电流时的电流增益（漏电流水平，取 h_FE 曲线小电流端，MJE13007 图 4 在 10 mA 约 21） */
export const BETA_LOW = 21
/**
 * 基极开路时的耐压 U_CEO：漏电流被放大后再倍增，αM = 1 时击穿，
 * 即 U_CEO = U_CBO/(1 + β)^{1/n}，约为 U_CBO 的 0.6 倍
 */
export const U_CEO = U_CBO / (1 + BETA_LOW) ** (1 / BJT.nM)

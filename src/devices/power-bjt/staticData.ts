// 2.3 静态特性的数据（纯函数，便于测试）：输出特性曲线族与工作区、准饱和时 N⁻ 的空穴分布、
// 电流增益与饱和压降（含 MJE13007 手册读点）、四种基极接法的阻断特性。模型见 engine/physics/bjt.ts
import { EPS_SI, Q, kelvin, niSi } from '../../engine/physics/pn'
import { BETA_LOW, BJT, MU_C, U_CBO, UT, gainAt, pointIb, quasiEdge, satEdge, uceAt, websterGain, type BjtPoint } from '../../engine/physics/bjt'

// ───────────── 输出特性 ─────────────

/** 曲线族的基极电流（A）与坐标范围 */
export const FAMILY = {
  ibs: [0.05, 0.1, 0.2, 0.35, 0.6],
  uMax: 20,
  iMax: 12,
}

export type Region = 'cutoff' | 'active' | 'quasi' | 'sat'

/**
 * 工作区：I_B = 0 截止；集电结在基区一侧（C'）反偏为放大区；C' 正偏、N⁻ 靠衬底一端还没被淹没为准饱和；
 * N⁻ 靠衬底一端的空穴浓度也超过 N_C（整个 N⁻ 都被淹没）为饱和
 */
export function regionOf(p: BjtPoint, Ib: number): Region {
  if (Ib <= 0) return 'cutoff'
  if (p.Ubci < 0) return 'active'
  return p.pW >= BJT.NC ? 'sat' : 'quasi'
}

/** 一条输出特性（I_B 固定），U_CE 从 0 到 uMax */
export function outputCurve(Ib: number, n = 90, uMax = FAMILY.uMax) {
  const pts: [number, number][] = []
  for (let k = 0; k <= n; k++) {
    // 小 U_CE 处取点更密（准饱和、饱和在左边）
    const u = uMax * (k / n) ** 1.6
    pts.push([u, u === 0 ? 0 : pointIb(Ib, u).Ic])
  }
  return pts
}

/** 两条分界线（I_C 按对数从 5 mA 取到 iMax，小电流端也画得准）：放大 / 准饱和（U_BC' = 0）、准饱和 / 饱和（衬底一端 p = N_C） */
export function regionEdges(n = 36, iMax = FAMILY.iMax) {
  const q: [number, number][] = []
  const s: [number, number][] = []
  const i0 = 0.005
  for (let k = 0; k <= n; k++) {
    const I = i0 * (iMax / i0) ** (k / n)
    q.push([quasiEdge(I), I])
    s.push([satEdge(I), I])
  }
  return { quasi: q, sat: s }
}

// ───────────── 准饱和：N⁻ 里的空穴分布 ─────────────

/**
 * N⁻ 区的空穴浓度 p(x)（x 从基区一侧量起，cm）。由 Kull 模型同一组假设（空穴电流为零、准中性）：
 *   x(p) = [N_C ln(p₀/p) + 2(p₀ − p)]/g，g = J/(qμ_n U_T)
 * 按 p 从 p₀ 到 p_W 取点，换成 x。p₀ 很小（放大区）时整段都没有空穴
 */
export function holeProfile(p: Pick<BjtPoint, 'Ic' | 'p0' | 'pW'>, n = 80): { x: number; p: number }[] {
  const N = BJT.NC
  const W = BJT.WC
  const g = p.Ic / BJT.A / (Q * MU_C * UT)
  const p0 = p.p0
  const pW = Math.max(p.pW, 1)
  if (p0 < 1e9 || g <= 0) return [{ x: 0, p: p0 }, { x: W, p: pW }]
  const out: { x: number; p: number }[] = []
  const L0 = Math.log(p0)
  const L1 = Math.log(Math.max(pW, p0 * 1e-12))
  for (let k = 0; k <= n; k++) {
    const pk = Math.exp(L0 + ((L1 - L0) * k) / n)
    const x = (N * Math.log(p0 / pk) + 2 * (p0 - pk)) / g
    if (x > W) {
      out.push({ x: W, p: pk })
      break
    }
    out.push({ x, p: pk })
  }
  return out
}

// ───────────── 电流增益、饱和压降与手册读点 ─────────────

/**
 * MJE13007 手册（onsemi，Rev. 10，2025-04）典型曲线的读点（25 °C，读图误差约 5 %）：
 * 图 4 h_FE（U_CE = 5 V），图 2 U_CE(sat)（I_C/I_B = 5）
 */
export const DS = {
  hfe: [[0.1, 22.2], [0.3, 22.8], [1, 22.9], [2, 20], [3, 17.3], [5, 12.8], [7, 9.5], [8, 8.1], [9.5, 6.9]] as [number, number][],
  vsat: [[0.1, 0.06], [0.2, 0.074], [0.5, 0.11], [1, 0.16], [2, 0.27], [3, 0.39], [4, 0.53], [5, 0.7], [6, 0.93], [8, 1.51], [10, 2.81]] as [number, number][],
}

/** 模型的 h_FE（U_CE = 5 V）、只计韦伯斯特效应的 h_FE 与饱和压降（I_C/I_B = 5）曲线，I_C 按对数取点 */
export function gainCurves(n = 40, iMin = 0.05, iMax = 10) {
  const hfe: [number, number][] = []
  const web: [number, number][] = []
  const vsat: [number, number][] = []
  for (let k = 0; k <= n; k++) {
    const I = iMin * (iMax / iMin) ** (k / n)
    hfe.push([I, gainAt(I, 5).hFE])
    web.push([I, websterGain(I)])
    const s = uceAt(I, I / 5)
    if (s) vsat.push([I, s.Uce])
  }
  return { hfe, web, vsat }
}

// ───────────── 阻断：四种基极接法 ─────────────

/** 漏电流用耗尽层里的产生电流（产生寿命 τ_g，同第 1 章），A */
const TAU_G = 100e-6
const NI = niSi(kelvin(25))
function genCurrent(U: number) {
  const w = Math.min(BJT.WC, Math.sqrt((2 * EPS_SI * Math.max(0, U)) / (Q * BJT.NC)))
  return (Q * NI * w * BJT.A) / TAU_G
}

export type BaseConn = 'cex' | 'ces' | 'cer' | 'ceo'

/** 经电阻接法的电阻（Ω）与基极短路时的等效基区电阻（Ω，示意） */
export const R_BE = { ces: 0.5, cer: 100 }

const ALPHA = BETA_LOW / (1 + BETA_LOW)
const IS = BJT.IS
/** 发射结注入的发射极电流（小电流，A） */
const emitterI = (Ube: number) => (IS / ALPHA) * Math.expm1(Ube / UT)

/** 测试电流（A）：取与手册 U_CEO(sus) 相同的 10 mA */
export const I_SUS = 0.01

/**
 * 某种接法在集电极电流 I_C 时的集电结电压（U_CE 近似等于它）。集电结的电流 = 倍增因子 × 进入耗尽层的电流：
 *   I_C = M(U)·[I_gen(U) + αI_E]
 *  - cex（基极反偏，发射结截止）：I_E = 0；
 *  - ces、cer（基极经电阻 R 接发射极）：发射结电压 U_BE 由 I_C = I_E(U_BE) + U_BE/R 定（漏电流先从电阻流走）；
 *  - ceo（基极开路）：I_E = I_C（漏电流全部当作基极电流）。
 * 给定 I_C，左边随 U 单调增，二分求 U。按电流取点，回扫（电流增大、电压反而下降）自然出现
 */
/** 某种接法在集电极电流 I_C 时的发射极电流 */
function emitterOf(conn: BaseConn, Ic: number) {
  if (conn === 'ceo') return Ic
  if (conn === 'cex') return 0
  const R = R_BE[conn]
  let lo = 0
  let hi = 1.2
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2
    if (emitterI(mid) + mid / R > Ic) hi = mid
    else lo = mid
  }
  return emitterI((lo + hi) / 2)
}

function blockU(conn: BaseConn, Ic: number) {
  const IE = emitterOf(conn, Ic)
  // 用没有奇点的残差 I_C·[1 − (U/U_CBO)^n] − (I_gen + αI_E)：随 U 单调减，在 [0, U_CBO] 里有唯一的根
  // （直接用 M(U) 要在 U_CBO 附近截断，倍增因子封顶，大电流的根就解不出来）
  const res = (U: number) => Ic * (1 - (U / U_CBO) ** BJT.nM) - (genCurrent(U) + ALPHA * IE)
  let lo = 0
  let hi = U_CBO
  for (let k = 0; k < 90; k++) {
    const mid = (lo + hi) / 2
    if (res(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** 某种接法在电流 I_C 时的残差（测试用：根应当解得准） */
export function blockResidual(conn: BaseConn, Ic: number) {
  const U = blockU(conn, Ic)
  return { U, rel: Math.abs(Ic * (1 - (U / U_CBO) ** BJT.nM) - genCurrent(U) - ALPHA * emitterOf(conn, Ic)) / Ic }
}


/** 一种接法的阻断特性 [U_CE, I_C]，I_C 按对数从 10⁻¹⁰ 取到 iMax */
export function blockCurve(conn: BaseConn, iMax = 1): [number, number][] {
  const pts: [number, number][] = []
  for (let k = 0; k <= 200; k++) {
    const I = 1e-10 * (iMax / 1e-10) ** (k / 200)
    pts.push([blockU(conn, I), I])
  }
  return pts
}

/** 各接法在测试电流 I_SUS 时的电压 */
export function blockVoltage(conn: BaseConn) {
  return blockU(conn, I_SUS)
}

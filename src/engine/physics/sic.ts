// 1.7 SiC 肖特基二极管的模型（建在 schottky.ts 的通用肖特基模型上）。
//
// 一、"1200 V 理想设计"的 Si / 4H-SiC 漂移区（第 1、2 步）：三角形电场、峰值刚好到临界场强 E_C，
//     临界场强取常数（Si 0.25 MV/cm、4H-SiC 2.5 MV/cm，文献中约 0.2–0.3 与 2–3 MV/cm，随掺杂变化），
//     于是 W = 2U_BR/E_C、N_D = ε_sE_C²/(2qU_BR)。两只假想的肖特基用这两个漂移区，面积都取 0.3 cm²，比 100 A/cm² 时的压降。
// 二、示例 SiC 肖特基（第 3、4 步）：1200 V / 30 A。漂移区按实际产品的穿通型设计（1.2 讲过的梯形电场）：
//     厚 10 µm、5×10¹⁵ cm⁻³（比理想设计淡，耐压留了裕量），qφ_B = 1.2 eV（Ti 一类的金属在 4H-SiC 上约 1.1–1.3 eV），
//     面积按 STPSC10H12（DS11566 Rev 5）的结电容反推：800 V 时 47 pF，耗尽层已穿通（C = εA/W）→ 10 A 的芯片约 0.055 cm²；
//     放大 3 倍到 30 A，取 0.16 cm²。衬底、接触等的串联比电阻是校准量：让 30 A、25 °C 的 U_F 等于 STPSC10H12 的典型值 1.35 V
//     （10 A 的芯片放大 3 倍，电流密度相同），得 1.12 mΩ·cm²（N⁺ 衬底 350 µm、约 0.02 Ω·cm 时约 0.7 mΩ·cm²，同一量级）；
//     它随温度的变化按漂移区的迁移率（示意），150 °C 时算出 1.78 V，手册典型值 1.75 V。\n//     只标定了这两个点（800 V 电容、25 °C 正向压降）：零偏电容约 2980 pF（手册折算约 2180 pF）；漏电流只算热电子发射，远小于实测，页面不用。
import { Q } from './pn'
import { SI_MAT, SIC_MAT, schottky, type SkyDevice, type SkyMaterial } from './schottky'

/** 比较用的耐压（V） */
export const BV_CMP = 1200
/** 临界场强（V/cm，常数近似） */
export const EC = { si: 0.25e6, sic: 2.5e6 }
/** 第 2 步比较的电流密度（A/cm²），与 1.1、1.6 相同 */
export const J_CMP = 100

/** 理想设计的漂移区：掺杂、厚度、迁移率与单极型比电阻（Ω·cm²） */
export function idealDrift(mat: SkyMaterial, Ec: number, BV = BV_CMP) {
  const ND = (mat.eps * Ec * Ec) / (2 * Q * BV)
  const W = (2 * BV) / Ec
  const mu = mat.mu(ND)
  return { ND, W, Ec, mu, Ron: W / (Q * mu * ND) }
}

export const IDEAL = { si: idealDrift(SI_MAT, EC.si), sic: idealDrift(SIC_MAT, EC.sic) }

/** 第 1、2 步的两只"1200 V 理想设计"肖特基（只为比较漂移区；面积 0.3 cm²，30 A 时 100 A/cm²） */
export const CMP = {
  si: schottky({ mat: SI_MAT, BV: BV_CMP, ND: IDEAL.si.ND, W: IDEAL.si.W, A: 0.3, IF: 30, phiB: 0.75, Rsub: 0 }),
  sic: schottky({ mat: SIC_MAT, BV: BV_CMP, ND: IDEAL.sic.ND, W: IDEAL.sic.W, A: 0.3, IF: 30, phiB: 1.2, Rsub: 0 }),
}

/** 耗尽层里 x（cm，从界面算起）处的电场（V/cm）：穿通前是三角形，穿通后是梯形 */
export function fieldAt(d: SkyDevice, x: number, U: number) {
  if (x < 0 || x > d.W) return 0
  const w = d.depletion(U)
  if (x > w) return 0
  return Math.max(0, d.field(U) - (Q * d.ND * x) / d.eps)
}

/** 穿通型漂移区按常数临界场强估算的击穿电压（V，平行平面，不计终端） */
export function bvPT(mat: SkyMaterial, ND: number, W: number, Ec: number) {
  const wFull = (mat.eps * Ec) / (Q * ND)
  return W >= wFull ? (mat.eps * Ec * Ec) / (2 * Q * ND) : Ec * W - (Q * ND * W * W) / (2 * mat.eps)
}

const ND_EX = 5e15
const W_EX = 10e-4

/** 示例 SiC 肖特基（1200 V / 30 A） */
export const SIC = schottky({
  mat: SIC_MAT,
  BV: bvPT(SIC_MAT, ND_EX, W_EX, EC.sic),
  ND: ND_EX,
  W: W_EX,
  A: 0.16,
  IF: 30,
  phiB: 1.2,
  Rsub: 1.12e-3,
})

/** 额定电压（V） */
export const SIC_URRM = 1200

/**
 * 正向压降随温度的交点（A）：25 °C 与 tC 两条 U_F–I_F 曲线相交处。交点以下热的压降低（负温度系数），以上热的压降高（正温度系数）
 */
export function crossSic(tC: number, d: SkyDevice = SIC) {
  let lo = 0.01
  let hi = 10 * d.IF
  const f = (I: number) => d.forward(I, tC).U - d.forward(I, 25).U
  if (f(lo) > 0 || f(hi) < 0) return null
  for (let k = 0; k < 60; k++) {
    const mid = Math.sqrt(lo * hi)
    if (f(mid) < 0) lo = mid
    else hi = mid
  }
  return Math.sqrt(lo * hi)
}

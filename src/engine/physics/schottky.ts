// 肖特基二极管的模型：金属 / N⁻ 漂移区 / N⁺ 衬底。坐标：x 从金属–半导体界面（x = 0）指向 N⁻N⁺ 界面（x = W），单位 cm。
// 材料（Si、4H-SiC）与器件参数可换：schottky(参数) 返回一只器件的各个函数。
//  - 1.6 的示例硅肖特基 SKY：200 V 级，芯片面积与示例 PiN 相同（0.3 cm²，30 A 时 100 A/cm²）
//  - 1.7 的示例 SiC 肖特基与"1200 V 理想设计"的 Si / SiC 漂移区对比，见 sic.ts
//
// 模型与简化（页面「示意说明」同步）：
//  - 正向：势垒上的压降按热电子发射 U_b = U_T ln(J/J_S + 1)，加上漂移区的欧姆压降 J·W/(qμ_nN_D)（只有多子，没有电导调制），
//    再加衬底等的欧姆压降 J·R_sub（只有 SiC 示例有；随温度的变化按漂移区的迁移率，示意）。不计空穴注入（金属向 N 区注入的少子电流与电子电流相比可以忽略）。
//  - 反向：漏电流 = 热电子发射的饱和电流，势垒按界面电场的镜像力降低 Δφ = √(qE/(4πε_s))。不计边缘与表面漏电。
//  - 势垒高度 φ_B 不随温度变化。
//  - 耗尽层：碰到 N⁺ 之前是三角形电场；之后（穿通）电场变成梯形，多出的电压按 W 宽的平板电容加上去（N⁺ 极浓，不再展宽）。
//  - 关断：没有少子存储，电流过零后只给耗尽层电容充电（耗尽层近似），外电路与 1.4 的手册测法相同。
import { EPS_SI, K_B, Q, kelvin } from './pn'
import { bvParallel, munDoped, wAtBV } from './pin'

/** 真空介电常数（F/cm） */
export const EPS0 = 8.854188e-14

export interface SkyMaterial {
  /** 介电常数（F/cm） */
  eps: number
  /** 有效理查森常数（A/(cm²·K²)） */
  Astar: number
  /** 300 K 的导带有效态密度（cm⁻³） */
  Nc300: number
  /** 25 °C 时按掺杂的电子迁移率（cm²/(V·s)） */
  mu: (ND: number) => number
  /** 迁移率的温度指数 μ ∝ T^muExp */
  muExp: number
}

/** 硅：迁移率按 1.1 的 Caughey–Thomas，温度按 T^−2.42（与 1.3 相同） */
export const SI_MAT: SkyMaterial = { eps: EPS_SI, Astar: 110, Nc300: 2.86e19, mu: munDoped, muExp: -2.42 }

/**
 * 4H-SiC 的电子迁移率（cm²/(V·s)，25 °C，沿 c 轴）：Baliga《Fundamentals of Power Semiconductor Devices》的经验式，
 * 低掺杂约 1140，1.4×10¹⁶ cm⁻³ 时约 955
 */
export const munSiC = (N: number) => {
  const a = N ** 0.61
  return (4.05e13 + 20 * a) / (3.55e10 + a)
}

/** 4H-SiC：ε_r = 9.7，A* = 146，N_c = 1.69×10¹⁹；迁移率的温度指数取 −2.4（文献约 −2.1 到 −2.7，示意） */
export const SIC_MAT: SkyMaterial = { eps: 9.7 * EPS0, Astar: 146, Nc300: 1.69e19, mu: munSiC, muExp: -2.4 }

export interface SkyParams {
  mat: SkyMaterial
  /** 击穿电压（V，模型的设计值；关断波形超过它就算越界） */
  BV: number
  /** N⁻ 漂移区掺杂（cm⁻³）与厚度（cm） */
  ND: number
  W: number
  /** 芯片面积（cm²）与额定电流（A） */
  A: number
  IF: number
  /** 势垒高度 φ_B（V；以 eV 计就是 qφ_B） */
  phiB: number
  /** 衬底、接触等的串联比电阻（Ω·cm²，25 °C），与漂移区一样按迁移率随温度变化（示意） */
  Rsub: number
}

const T_REF_SKY = 25
const UT = (tC: number) => K_B * kelvin(tC)

/** 一只肖特基二极管的模型函数（电压、电流都取正值） */
export function schottky(p: SkyParams) {
  const { mat, ND, W, A } = p
  const eps = mat.eps
  const Nc = (tC: number) => mat.Nc300 * (kelvin(tC) / 300) ** 1.5
  /** 内建电势 U_bi = φ_B − (E_c − E_F)/q（V） */
  const ubi = (tC = T_REF_SKY) => p.phiB - UT(tC) * Math.log(Nc(tC) / ND)
  /** 漂移区的电子迁移率（cm²/(V·s)） */
  const mu = (tC = T_REF_SKY) => mat.mu(ND) * (kelvin(tC) / kelvin(T_REF_SKY)) ** mat.muExp
  /** 耗尽层碰到 N⁺ 时的反向电压（V） */
  const uPunch = (Q * ND * W * W) / (2 * eps) - ubi()
  /** 反向电压 U（V）下的耗尽层宽度（cm），到 W 为止 */
  const depletion = (U: number) => Math.min(W, Math.sqrt((2 * eps * Math.max(0, ubi() + U)) / (Q * ND)))
  /** 界面处的电场（V/cm）：穿通前是三角形的峰值，穿通后是梯形的峰值 */
  const field = (U: number) => (U <= uPunch ? (Q * ND * depletion(U)) / eps : (U + ubi()) / W + (Q * ND * W) / (2 * eps))
  /** 镜像力使势垒降低的量（V） */
  const lowering = (U: number) => Math.sqrt((Q * field(U)) / (4 * Math.PI * eps))
  /** 饱和电流密度 J_S = A*T²e^{−q(φ_B − Δφ)/kT}（A/cm²）；dPhi 为镜像力降低的量 */
  const jSat = (tC = T_REF_SKY, dPhi = 0) => mat.Astar * kelvin(tC) ** 2 * Math.exp(-(p.phiB - dPhi) / UT(tC))
  /** 正向：电流 I（A）下势垒上的压降、漂移区压降、衬底压降与端电压（V） */
  function forward(I: number, tC = T_REF_SKY) {
    const J = Math.max(0, I) / A
    const Ub = UT(tC) * Math.log(J / jSat(tC) + 1)
    const Ud = (J * W) / (Q * mu(tC) * ND)
    const Us = (J * p.Rsub * mat.mu(ND)) / mu(tC)
    return { J, Ub, Ud, Us, U: Ub + Ud + Us }
  }
  /**
   * 反向漏电流（A）：反向电压 U（V）、结温 tC（°C）。
   * 净电流 = 金属翻进 N⁻ 的热电子发射 × (1 − e^{−U/U_T})：零偏时两个方向相抵，净电流为零；
   * 反压超过零点几伏后第二个因子就是 1，只剩金属一侧的发射
   */
  const reverse = (U: number, tC = T_REF_SKY) => A * jSat(tC, lowering(U)) * (1 - Math.exp(-Math.max(0, U) / UT(tC)))
  /**
   * 结电容上的电荷面密度 σ（C/cm²，每个电极上的电荷）→ 二极管电压（V，反偏为负）；结温只影响 U_bi。
   * 穿通之前 σ 就是耗尽层裸露的施主电荷；穿通之后 N⁻ 已全部耗尽，多出的电荷在两端（金属与 N⁺）上，按宽 W 的平板电容
   */
  function uOfCharge(s: number, tC = T_REF_SKY) {
    const s1 = Q * ND * W
    const U = s <= s1 ? (s * s) / (2 * Q * ND * eps) : (s1 * W) / (2 * eps) + ((s - s1) * W) / eps
    return -(U - ubi(tC))
  }
  /** 反向电压 U（V）下结电容上的电荷面密度（C/cm²，含义见 uOfCharge） */
  function chargeAt(U: number, tC = T_REF_SKY) {
    const s1 = Q * ND * W
    const u = U + ubi(tC)
    return u <= (Q * ND * W * W) / (2 * eps) ? Math.sqrt(2 * eps * Q * ND * Math.max(0, u)) : s1 + ((u - (s1 * W) / (2 * eps)) * eps) / W
  }
  return { ...p, eps, ubi, mu, uPunch, depletion, field, lowering, jSat, forward, reverse, uOfCharge, chargeAt }
}

export type SkyDevice = ReturnType<typeof schottky>

/** 额定电压对应的 N⁻ 掺杂（Baliga 式 BV = 5.34×10¹³·N^−3/4 反解） */
const ndFor = (BV: number) => (5.34e13 / BV) ** (4 / 3)

const BV0 = 200
const ND0 = ndFor(BV0)

/**
 * 1.6 的示例硅肖特基：漂移区按平行平面击穿刚好 200 V 设计（Baliga 经验式，与 1.1 相同）：N_D ≈ 1.7×10¹⁵ cm⁻³、W ≈ 12.5 µm；
 * 势垒高度 qφ_B = 0.75 eV（在硅上常见金属硅化物的 0.66–0.87 eV 之间）
 */
export const SKY = schottky({ mat: SI_MAT, BV: BV0, ND: ND0, W: wAtBV(ND0), A: 0.3, IF: 30, phiB: 0.75, Rsub: 0 })

// 1.6 各处沿用的名字（示例硅肖特基）
export const builtInSky = SKY.ubi
export const depletionSky = SKY.depletion
export const interfaceField = SKY.field
export const imageLowering = SKY.lowering
export const forwardSky = SKY.forward
export const reverseSky = SKY.reverse

/**
 * 耐压–正向压降（1.6 第 4 步）：按耐压 BV（V）设计漂移区（Baliga，平行平面），电流密度 J（A/cm²）、25 °C 时
 * 硅肖特基的势垒压降与漂移区压降（单极型，没有电导调制）
 */
export function skyAtBV(BV: number, J = 100) {
  const ND = ndFor(BV)
  const W = wAtBV(ND)
  const Ub = UT(T_REF_SKY) * Math.log(J / SKY.jSat() + 1)
  const Ud = (J * W) / (Q * munDoped(ND) * ND)
  return { BV, ND, W, Ub, Ud, U: Ub + Ud }
}

/** 漂移区按 BV 设计时的掺杂与厚度（给 PiN 一侧用同样的漂移区） */
export const driftFor = (BV: number) => {
  const ND = ndFor(BV)
  return { ND, W: wAtBV(ND), BV: bvParallel(ND) }
}

// ───────────── 关断（手册测法，与 1.4 相同的外电路） ─────────────

export interface SkyOffParams {
  IF: number
  UR: number
  /** 电流下降率（A/s）、回路杂散电感（H）与回路电阻（Ω） */
  didt: number
  Ls: number
  Rs: number
}

export interface SkyWave {
  t: Float64Array
  i: Float64Array
  u: Float64Array
  /** 反向电压超过器件的击穿设计值（模型不算雪崩）：之后的波形不可信，调用方不能当作有效结果 */
  overBV: boolean
}

/**
 * 关断（结温 tC）：电流按 di/dt 下降，过零之前二极管正偏（u = 正向压降）；过零之后没有存储电荷要抽，
 * 反向电流只给耗尽层充电，耗尽层展宽、电压升高；二极管电压接近 −U_R 后，回路里只剩 U_R、L_σ 与 R_σ（LC 振荡）。
 * 状态量是结电容上的电荷 σ（零偏时为 σ₀；穿通前就是裸露的施主），电压由 uOfCharge 给出
 */
export function turnOffSchottky(d: SkyDevice, p: SkyOffParams, tEnd: number, frameDt = 0.5e-9, tC = T_REF_SKY): SkyWave {
  const dt = 0.01e-9
  const n = Math.floor(tEnd / frameDt) + 1
  const out: SkyWave = { t: new Float64Array(n), i: new Float64Array(n), u: new Float64Array(n), overBV: false }
  const s0 = d.chargeAt(0, tC)
  let i = p.IF
  let s = s0
  let ramp = true
  let f = 0
  for (let k = 0; f < n; k++) {
    const t = k * dt
    let u: number
    if (s <= s0 && i >= 0) {
      // 正偏导通：耗尽层在零偏宽度附近（正偏时略窄，电荷差别可忽略）
      s = s0
      u = d.forward(i, tC).U
    } else u = d.uOfCharge(s, tC)
    if (t >= f * frameDt - 1e-15) {
      out.t[f] = t
      out.i[f] = i
      out.u[f] = u
      f++
    }
    if (-u > d.BV) out.overBV = true
    // 反向电流给耗尽层充电（σ 增大），正向电流放电
    if (i < 0 || s > s0) s = Math.max(s0, s - (i * dt) / d.A)
    // 恒下降段：开关管两端电压 U_R + u + R_σi − L_σ·di/dt 还没降到零之前，电流按 di/dt 下降
    if (ramp && p.UR + u + p.Rs * i - p.Ls * p.didt > 0) i -= p.didt * dt
    else {
      ramp = false
      i -= (dt * (p.UR + u + p.Rs * i)) / p.Ls
    }
  }
  return out
}

/** 1.6 的示例硅肖特基的关断 */
export const turnOffSky = (p: SkyOffParams, tEnd: number, frameDt = 0.5e-9) => turnOffSchottky(SKY, p, tEnd, frameDt)

/**
 * 关断的参数（时间在两个零点处线性插值）。波形越界（overBV）或没有完整的第一个反向脉冲（出现负电流、再回到零）时返回 null：
 *  - t0：电流过零；t1：反向电流第一次回到零（耗尽层第一次充到最宽、电压到峰值）
 *  - I_RM：反向电流峰值（A，正值）
 *  - Qc：t0 到 t1 之间反向电流的面积（C），即这一次充电的电荷。电压冲过 U_R 时充得比静态值多
 *  - U_RM：电压峰值（V，正值）
 * 注意 Qc 与 PiN 的 Q_rr 积分终点不同（PiN 按 1.4 的 t₂ 外推），只作量级对比
 */
export function offParamsSky(w: SkyWave) {
  if (w.overBV) return null
  const { t, i, u } = w
  // 从反向脉冲中途开始的波形（第一个样本已是负电流）找不到过零点
  if (i[0] < 0) return null
  // 第一个负样本 k0（电流在 k0−1 与 k0 之间过零），之后第一个非负样本 k1（在 k1−1 与 k1 之间回到零）
  let k0 = 1
  while (k0 < t.length && i[k0] >= 0) k0++
  let k1 = k0 + 1
  while (k1 < t.length && i[k1] < 0) k1++
  if (k0 >= t.length || k1 >= t.length) return null
  const zero = (k: number) => t[k - 1] + (i[k - 1] / (i[k - 1] - i[k])) * (t[k] - t[k - 1])
  const t0 = zero(k0)
  const t1 = zero(k1)
  let IRM = -i[k0]
  let Qc = -(i[k0] / 2) * (t[k0] - t0) - (i[k1 - 1] / 2) * (t1 - t[k1 - 1])
  for (let k = k0 + 1; k < k1; k++) {
    IRM = Math.max(IRM, -i[k])
    Qc -= ((i[k] + i[k - 1]) / 2) * (t[k] - t[k - 1])
  }
  let URM = 0
  for (let j = 0; j < u.length; j++) URM = Math.max(URM, -u[j])
  return { t0, t1, IRM, Qc, URM }
}

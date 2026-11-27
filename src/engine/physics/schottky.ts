// 示例硅肖特基二极管（1.6）：金属 / N⁻ 漂移区 / N⁺ 衬底，200 V 级，芯片面积与示例 PiN 相同（0.3 cm²，30 A 时 100 A/cm²）。
// 坐标：x 从金属–半导体界面（x = 0）指向 N⁻N⁺ 界面（x = W），单位 cm。
//
// 模型与简化（页面「示意说明」同步）：
//  - 漂移区按平行平面击穿刚好 200 V 设计（Baliga 经验式，与 1.1 相同）：N_D ≈ 1.7×10¹⁵ cm⁻³、W ≈ 12.5 µm。
//  - 正向：势垒上的压降按热电子发射 U_b = U_T ln(J/J_S + 1)，加上漂移区的欧姆压降 J·W/(qμ_nN_D)（只有多子，没有电导调制）。
//    不计空穴注入（金属向 N 区注入的少子电流与电子电流相比可以忽略）。
//  - 反向：漏电流 = 热电子发射的饱和电流，势垒按界面电场的镜像力降低 Δφ = √(qE/(4πε_s))。不计边缘与表面漏电。
//  - 势垒高度 φ_B = 0.75 V（qφ_B = 0.75 eV，在硅上常见金属硅化物的 0.66–0.87 eV 之间），不随温度变化。
//  - 关断：没有少子存储，电流过零后只给耗尽层电容充电（耗尽层近似），外电路与 1.4 的手册测法相同。
//    只适用于耗尽层到达 N⁺ 之前（穿通、击穿之后不算，turnOffSky 用 punched 标出）。
import { EPS_SI, K_B, Q, kelvin } from './pn'
import { bvParallel, munDoped, wAtBV } from './pin'

/** 额定电压对应的 N⁻ 掺杂（Baliga 式 BV = 5.34×10¹³·N^−3/4 反解） */
const ndFor = (BV: number) => (5.34e13 / BV) ** (4 / 3)

const BV0 = 200
const ND0 = ndFor(BV0)

export const SKY = {
  /** 额定电压（V） */
  BV: BV0,
  /** N⁻ 漂移区掺杂（cm⁻³）与厚度（cm） */
  ND: ND0,
  W: wAtBV(ND0),
  /** 芯片面积（cm²），与示例 PiN 相同 */
  A: 0.3,
  /** 额定电流（A） */
  IF: 30,
  /** 势垒高度 φ_B（V；qφ_B = 0.75 eV） */
  phiB: 0.75,
  /** 有效理查森常数（A/(cm²·K²)，n 型硅） */
  Astar: 110,
}

const T_REF_SKY = 25

const UT = (tC: number) => K_B * kelvin(tC)
/** 导带有效态密度（cm⁻³） */
const Nc = (tC: number) => 2.86e19 * (kelvin(tC) / 300) ** 1.5

/** 内建电势 U_bi = φ_B − (E_c − E_F)/q（V），25 °C 约 0.50 V */
export const builtInSky = (tC = T_REF_SKY, ND = SKY.ND) => SKY.phiB - UT(tC) * Math.log(Nc(tC) / ND)

/** 漂移区的电子迁移率（cm²/(V·s)）：按掺杂（1.1 的 Caughey–Thomas），温度按 T^−2.42（与 1.3 相同） */
const muSky = (tC = T_REF_SKY, ND = SKY.ND) => munDoped(ND) * (kelvin(tC) / kelvin(T_REF_SKY)) ** -2.42

/** 反向电压 U（V，正值）下的耗尽层宽度（cm），到 W 为止 */
export function depletionSky(U: number) {
  return Math.min(SKY.W, Math.sqrt((2 * EPS_SI * Math.max(0, builtInSky() + U)) / (Q * SKY.ND)))
}

/** 界面处的电场（V/cm）：三角形电场的峰值 */
export const interfaceField = (U: number) => (Q * SKY.ND * depletionSky(U)) / EPS_SI

/** 镜像力使势垒降低的量（V） */
export const imageLowering = (U: number) => Math.sqrt((Q * interfaceField(U)) / (4 * Math.PI * EPS_SI))

/** 饱和电流密度 J_S = A*T²e^{−q(φ_B − Δφ)/kT}（A/cm²）；dPhi 为镜像力降低的量 */
const jSat = (tC = T_REF_SKY, dPhi = 0) => SKY.Astar * kelvin(tC) ** 2 * Math.exp(-(SKY.phiB - dPhi) / UT(tC))

/** 正向：电流 I（A）下势垒上的压降、漂移区压降与端电压（V） */
export function forwardSky(I: number, tC = T_REF_SKY) {
  const J = Math.max(0, I) / SKY.A
  const Ub = UT(tC) * Math.log(J / jSat(tC) + 1)
  const Ud = (J * SKY.W) / (Q * muSky(tC) * SKY.ND)
  return { J, Ub, Ud, U: Ub + Ud }
}

/**
 * 反向漏电流（A，正值）：反向电压 U（V）、结温 tC（°C）。
 * 净电流 = 金属翻进 N⁻ 的热电子发射 × (1 − e^{−U/U_T})：零偏时两个方向相抵，净电流为零；
 * 反压超过零点几伏后第二个因子就是 1，只剩金属一侧的发射
 */
export const reverseSky = (U: number, tC = T_REF_SKY) => SKY.A * jSat(tC, imageLowering(U)) * (1 - Math.exp(-Math.max(0, U) / UT(tC)))

/**
 * 耐压–正向压降（1.6 第 4 步）：按耐压 BV（V）设计漂移区（Baliga，平行平面），电流密度 J（A/cm²）、25 °C 时
 * 肖特基的势垒压降与漂移区压降（单极型，没有电导调制）
 */
export function skyAtBV(BV: number, J = 100) {
  const ND = ndFor(BV)
  const W = wAtBV(ND)
  const Ub = UT(T_REF_SKY) * Math.log(J / jSat() + 1)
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
  /** 越界（之后的波形不可信，调用方不能当作有效结果）：
   *  overBV = 反向电压超过额定 200 V（平行平面击穿，模型不算雪崩）；punched = 耗尽层碰到 N⁺（约 206 V，模型不算穿通后的电荷） */
  overBV: boolean
  punched: boolean
}

/**
 * 关断：电流按 di/dt 下降，过零之前二极管正偏（u = 正向压降）；过零之后没有存储电荷要抽，
 * 反向电流只给耗尽层充电，耗尽层展宽、电压升高；二极管电压接近 −U_R 后，回路里只剩 U_R、L_σ 与 R_σ（LC 振荡）。
 * 电荷 Q = qN_D·A·(w − w₀)，电压 −u = qN_D·w²/(2ε_s) − U_bi
 */
export function turnOffSky(p: SkyOffParams, tEnd: number, frameDt = 0.5e-9): SkyWave {
  const dt = 0.01e-9
  const n = Math.floor(tEnd / frameDt) + 1
  const out: SkyWave = { t: new Float64Array(n), i: new Float64Array(n), u: new Float64Array(n), overBV: false, punched: false }
  const ubi = builtInSky()
  const w0 = depletionSky(0)
  const k = (Q * SKY.ND) / (2 * EPS_SI)
  let i = p.IF
  let w = w0
  let ramp = true
  let f = 0
  for (let s = 0; f < n; s++) {
    const t = s * dt
    let u: number
    if (w <= w0 && i >= 0) {
      // 正偏导通：耗尽层在零偏宽度附近（正偏时略窄，电荷差别可忽略）
      w = w0
      u = forwardSky(i).U
    } else u = -(k * w * w - ubi)
    if (t >= f * frameDt - 1e-15) {
      out.t[f] = t
      out.i[f] = i
      out.u[f] = u
      f++
    }
    if (-u > SKY.BV) out.overBV = true
    // 反向电流给耗尽层充电（w 增大），正向电流放电
    if (i < 0 || w > w0) w = Math.min(SKY.W, Math.max(w0, w - (i * dt) / (Q * SKY.ND * SKY.A)))
    if (w >= SKY.W) out.punched = true
    // 恒下降段：开关管两端电压 U_R + u + R_σi − L_σ·di/dt 还没降到零之前，电流按 di/dt 下降
    if (ramp && p.UR + u + p.Rs * i - p.Ls * p.didt > 0) i -= p.didt * dt
    else {
      ramp = false
      i -= (dt * (p.UR + u + p.Rs * i)) / p.Ls
    }
  }
  return out
}

/**
 * 关断的参数（时间在两个零点处线性插值）。波形越界（overBV、punched）或没有完整的第一个反向脉冲（出现负电流、再回到零）时返回 null：
 *  - t0：电流过零；t1：反向电流第一次回到零（耗尽层第一次充到最宽、电压到峰值）
 *  - I_RM：反向电流峰值（A，正值）
 *  - Qc：t0 到 t1 之间反向电流的面积（C），即这一次充电的电荷。电压冲过 U_R 时充得比静态值多
 *  - U_RM：电压峰值（V，正值）
 * 注意 Qc 与 PiN 的 Q_rr 积分终点不同（PiN 按 1.4 的 t₂ 外推），只作量级对比
 */
export function offParamsSky(w: SkyWave) {
  if (w.overBV || w.punched) return null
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

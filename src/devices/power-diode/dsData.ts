// 1.8 数据手册与选型用到的手册数值与计算（全部来自 ST 官网的数据手册 PDF，2026-11-28 重新下载核对）。
// - STTH3012：DS4653 Rev 3（2023-12），硅超快恢复，1200 V / 30 A
// - STPSC20H12：DS11651 Rev 6（2024-07），SiC 肖特基，1200 V / 20 A
// 两只都按 DO-247 LL 封装取热阻与额定电流的条件（同一种封装才好比较）。
// 曲线读数（"≈"）是从手册图上读的，精度约一个小格。

export const STTH = {
  name: 'STTH3012',
  doc: 'DS4653 Rev 3（2023-12）',
  url: 'https://www.st.com/resource/en/datasheet/stth3012.pdf',
  URRM: 1200,
  /** I_F(AV)：DO-247 LL，T_C = 135 °C，δ = 0.5 方波 */
  IFAV: 30,
  IFAV_TC: 135,
  IFRMS: 50,
  /** I_FSM：10 ms 正弦 */
  IFSM: 210,
  TjMax: 175,
  /** R_th(j-c) 最大值（DO-247 LL；典型 0.37） */
  Rth: 0.53,
  /** 手册的导通损耗公式 P = U0·I_F(AV) + r·I_F(RMS)² */
  U0: 1.6,
  r: 0.012,
  /** I_R 最大值：25 °C 20 µA，125 °C 150 µA（典型 15 µA），U_R = U_RRM */
  IRmax125: 150e-6,
}

export const SICD = {
  name: 'STPSC20H12',
  doc: 'DS11651 Rev 6（2024-07）',
  url: 'https://www.st.com/resource/en/datasheet/stpsc20h12.pdf',
  URRM: 1200,
  /** I_F(AV)：DO-247 LL，T_C = 150 °C，直流（注意：与 STTH3012 的方波定义不同） */
  IFAV: 20,
  IFAV_TC: 150,
  IFRMS: 38,
  TjMax: 175,
  /** R_th(j-c) 最大值（DO-247 LL；典型 0.40） */
  Rth: 0.55,
  U0: 1.07,
  r: 0.059,
  /** I_R 最大值：150 °C、U_R = U_RRM 时 800 µA（典型 60 µA） */
  IRmax150: 800e-6,
  /** 总电容电荷 Q_Cj：表 4 800 V 时 129 nC；图 9 读数 600 V ≈ 107 nC */
  QC800: 129e-9,
  QC600: 107e-9,
}

/**
 * STTH3012 图 7（典型值，U_R = 600 V，T_j = 125 °C）在 dI_F/dt = 200 A/µs 处的读数：
 * 三条曲线 I_F = 0.25 / 0.5 / 1 × I_F(AV)
 */
export const QRR_FIG7 = [
  { i: 7.5, q: 3.25e-6 },
  { i: 15, q: 4.0e-6 },
  { i: 30, q: 5.7e-6 },
]
/** STTH3012 图 5（同条件）在 200 A/µs 处的 I_RM 读数：I_F = 0.5 / 1 / 2 × I_F(AV) */
export const IRM_FIG5 = [
  { i: 15, a: 22 },
  { i: 30, a: 24.5 },
  { i: 60, a: 30 },
]
/** STTH3012 图 6 在 200 A/µs、I_F = 30 A 处的 t_rr 读数（首页的 48 ns 是 1 A、30 V、25 °C） */
export const TRR_FIG6 = 320e-9

/** 按读数折线插值（超出读数范围就报错：页面只在读数范围内取值） */
export function interp<T extends { i: number }>(p: T[], get: (x: T) => number, i: number): number {
  if (i < p[0].i - 1e-9 || i > p[p.length - 1].i + 1e-9) throw new Error(`插值越界：${i} A`)
  let k = 1
  while (k < p.length - 1 && i > p[k].i) k++
  const s = (i - p[k - 1].i) / (p[k].i - p[k - 1].i)
  return get(p[k - 1]) + s * (get(p[k]) - get(p[k - 1]))
}
export const qrrAt = (i: number) => interp(QRR_FIG7, (x) => x.q, i)
export const irmAt = (i: number) => interp(IRM_FIG5, (x) => x.a, i)

/** 方波电流：幅值 I、导通比例 δ */
export const squareAvg = (I: number, d: number) => I * d
export const squareRms = (I: number, d: number) => I * Math.sqrt(d)
/** 正弦半波的波形系数（有效值 / 平均值） */
export const FF_SINE = Math.PI / 2

/** 按正弦半波定义的额定电流：有效值相等 × 裕量（1.5–2） */
export const sineRatingNeeded = (Irms: number) => ({ lo: (1.5 * Irms) / FF_SINE, hi: (2 * Irms) / FF_SINE })

/** 选耐压：额定电压与母线电压之比，分几档 */
export type VoltClass = 'over' | 'tight' | 'dc' | 'ample'
export function voltClass(Ud: number, URRM = 1200): { ratio: number; cls: VoltClass } {
  const ratio = URRM / Ud
  const cls: VoltClass = ratio <= 1 ? 'over' : ratio < 1.5 ? 'tight' : ratio < 2 ? 'dc' : 'ample'
  return { ratio, cls }
}

/**
 * 1.8 的例子：斩波电路的续流二极管
 * 600 V 母线、负载电流 20 A、二极管导通比例 0.5、IGBT 开通时 dI_F/dt ≈ 200 A/µs、壳温 100 °C
 */
export const EX = { Ud: 600, IL: 20, d: 0.5, didt: 200, TC: 100 }
/** 恢复损耗的估算系数 E_rec ≈ k·Q_rr·U_d（不是标准公式，见 1.4「深入一步」；Infineon 模块手册约 0.73） */
export const K_REC = { lo: 0.5, hi: 0.7 }
/** 开关频率滑块（Hz，对数） */
export const F_RANGE = { min: 1e3, max: 100e3 }

export interface LossRange {
  cond: number
  /** 二极管内的恢复损耗（W），按 k 的范围 */
  rec: { lo: number; hi: number }
  /** 反向损耗的上限（W）：按手册最大漏电流 × 母线电压 × 截止比例 */
  rev: number
  total: { lo: number; hi: number }
  tj: { lo: number; hi: number }
}

const cond = (U0: number, r: number, Iavg: number, Irms: number) => U0 * Iavg + r * Irms * Irms

/** STTH3012 在例子工况、开关频率 f 下的损耗与结温 */
export function lossStth(f: number, ex = EX): LossRange {
  const Iavg = squareAvg(ex.IL, ex.d)
  const Irms = squareRms(ex.IL, ex.d)
  const c = cond(STTH.U0, STTH.r, Iavg, Irms)
  const q = qrrAt(ex.IL)
  const rec = { lo: K_REC.lo * q * ex.Ud * f, hi: K_REC.hi * q * ex.Ud * f }
  const rev = STTH.IRmax125 * ex.Ud * (1 - ex.d)
  const total = { lo: c + rec.lo + rev, hi: c + rec.hi + rev }
  return { cond: c, rec, rev, total, tj: { lo: ex.TC + total.lo * STTH.Rth, hi: ex.TC + total.hi * STTH.Rth } }
}

/** STPSC20H12：没有反向恢复；本例只计导通损耗与反向损耗（电容充电的开关损耗很小，不计） */
export function lossSic(ex = EX): LossRange {
  const Iavg = squareAvg(ex.IL, ex.d)
  const Irms = squareRms(ex.IL, ex.d)
  const c = cond(SICD.U0, SICD.r, Iavg, Irms)
  const rev = SICD.IRmax150 * ex.Ud * (1 - ex.d)
  const t = c + rev
  return { cond: c, rec: { lo: 0, hi: 0 }, rev, total: { lo: t, hi: t }, tj: { lo: ex.TC + t * SICD.Rth, hi: ex.TC + t * SICD.Rth } }
}

/** STTH3012 按估算系数 k 算出的结温刚好到 T_jmax 的开关频率 */
export function fLimitStth(k = K_REC.hi, ex = EX): number {
  const base = lossStth(0, ex)
  const q = qrrAt(ex.IL)
  return ((STTH.TjMax - ex.TC) / STTH.Rth - base.total.hi) / (k * q * ex.Ud)
}

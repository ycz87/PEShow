// 1.6 肖特基二极管用到的数据：示例肖特基与示例 PiN 的关断（手册测法，同样的 di/dt、反压与杂散电感；肖特基一侧另加 1 Ω 阻尼）、
// 漏电流随温度、耐压–正向压降。都来自模型（schottky.ts、pin.ts、pinTransient.ts）
import { PIN, forward, matAt, reverseI } from '../../engine/physics/pin'
import { recoveryDidt, turnOff } from '../../engine/physics/pinTransient'
import { Q } from '../../engine/physics/pn'
import { SKY, depletionSky, offParamsSky, reverseSky, skyAtBV, turnOffSky, driftFor } from '../../engine/physics/schottky'
import { toSeries, type Series } from './dynWaves'

/**
 * 关断的测试条件：两只二极管都按 30 A、500 A/µs 关断，杂散电感 50 nH。反向电压取 60 V：
 * 示例肖特基只能耐 200 V，杂散电感与结电容的振荡会冲到约 2 倍（100 V 时已冲到约 197 V）。
 * 回路电阻 Rs = 1 Ω 只用在肖特基一侧（让 LC 振荡衰减，示意）；PiN 一侧沿用 1.4 的模型，不加
 */
export const SKY_OFF = { IF: SKY.IF, UR: 60, didt: 500e6, Ls: 50e-9, Rs: 1 }
export const T_SKY_OFF = 0.25e-6

let offCache: ReturnType<typeof computeOff> | null = null

function computeOff() {
  const sky = turnOffSky(SKY_OFF, T_SKY_OFF)
  const s: Series = { t: sky.t, i: sky.i, u: sky.u }
  const pin = toSeries(turnOff({ UR: SKY_OFF.UR, didt: SKY_OFF.didt, Ls: SKY_OFF.Ls }, T_SKY_OFF, 1e-9, 'didt'))
  const rs = offParamsSky(sky)
  // 页面的工况是固定的：越界或脉冲不完整说明参数改坏了，开发时就报错，不让越界的波形当作结果显示
  if (!rs) throw new Error('1.6 关断工况越出示例肖特基模型的适用范围')
  // 耗尽层从零偏充到某个反压要多裸露的施主电荷（静态值）：充到 U_R 是"本该充的"，充到峰值 U_RM 是第一次脉冲实际充的
  const w0 = depletionSky(0)
  const charge = (U: number) => Q * SKY.ND * SKY.A * (depletionSky(U) - w0)
  const dep = { w0, w1: depletionSky(SKY_OFF.UR), Q: charge(SKY_OFF.UR), Qpeak: charge(rs.URM) }
  return { sky: s, rs, dep, pin, rp: recoveryDidt(pin.t, pin.i, pin.u) }
}

/** 两只二极管的关断波形与参数（第一次用到时算，约 0.2 s） */
export function skyOff() {
  if (!offCache) offCache = computeOff()
  return offCache
}

/** 漏电流随温度（A）：示例肖特基在反向电压 U 下；示例 PiN 在 1200 V 下（与 1.3 同一口径：耗尽层产生电流 × 倍增因子，不计表面漏电） */
export const T_LEAK = { min: 25, max: 150 }
export function leakCurves(U: number, n = 26) {
  const pts: { t: number; sky: number; pin: number }[] = []
  for (let k = 0; k < n; k++) {
    const t = T_LEAK.min + ((T_LEAK.max - T_LEAK.min) * k) / (n - 1)
    pts.push({ t, sky: reverseSky(U, t), pin: reverseI(PIN.URRM, matAt(t)) })
  }
  return pts
}

/** 耐压–正向压降（100 A/cm²、25 °C）：同一耐压下，肖特基（势垒 + 漂移区）与 PiN（漂移区按同样耐压设计，有电导调制） */
export const BV_RANGE = { min: 50, max: 600 }
export function bvCurves(n = 56) {
  const pts: { bv: number; ub: number; sky: number; pin: number }[] = []
  for (let k = 0; k < n; k++) {
    const bv = BV_RANGE.min + ((BV_RANGE.max - BV_RANGE.min) * k) / (n - 1)
    const s = skyAtBV(bv)
    pts.push({ bv, ub: s.Ub, sky: s.U, pin: pinAtBV(bv) })
  }
  return pts
}

/** 同样耐压的 PiN 在 100 A/cm² 时的芯片压降（V） */
export function pinAtBV(bv: number) {
  const d = driftFor(bv)
  return forward(100, { ND: d.ND, W: d.W, n: 121 }).U
}

let crossCache: number | null = null

/** 两条线的交点（V）：二分，算一次后缓存（图和正文共用） */
export function bvCross() {
  if (crossCache === null) crossCache = findCross()
  return crossCache
}

function findCross() {
  let lo = 100
  let hi = 400
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2
    if (skyAtBV(mid).U < pinAtBV(mid)) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * 真实器件（手册的脉冲测试最大值，额定电流）：耐压、电流、正向压降与温度口径（STPS60SM200C 为结温 T_j 25 °C，表 4；
 * MBR40250 为壳温 T_C 25 °C，第 2 页）。手册没有芯片面积，电流密度未知，只作位置参照。
 * lx、ly 是标签相对方点的偏移（像素），用引线连回方点，免得与交点、模型工作点重叠
 */
export const BV_PARTS = [
  { name: 'STPS60SM200C', bv: 200, i: 30, uf: 0.83, temp: 'T_j', lx: 18, ly: -60, anchor: 'start' },
  { name: 'MBR40250', bv: 250, i: 40, uf: 0.97, temp: 'T_C', lx: 18, ly: -30, anchor: 'start' },
]

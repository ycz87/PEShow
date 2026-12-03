// 2.4 开关特性的数据：默认电路（MJE13007 手册的电阻负载测试）的开关过程，与各种驱动下的结果（完整波形只缓存最近几组）
import { SW, switching, type SwFrame, type SwResult } from '../../engine/physics/bjtSwitch'

/** 完整波形只留最近用过的几组（每组几千帧），免得拖动滑块时越积越多 */
const LRU = 8
const cache = new Map<string, SwResult>()
const key = (IB1: number, IB2: number, baker: boolean) => `${IB1.toFixed(2)}|${IB2.toFixed(2)}|${baker}`

/** 某一驱动下的开关过程（I_B1、I_B2 取到 0.01 A） */
export function runSwitch(IB1: number, IB2: number, baker = false): SwResult {
  const k = key(IB1, IB2, baker)
  let r = cache.get(k)
  if (r) cache.delete(k)
  else r = switching(IB1, IB2, baker)
  cache.set(k, r)
  while (cache.size > LRU) cache.delete(cache.keys().next().value!)
  return r
}

/** 趋势图只要存储时间与导通压降：只缓存这两个数 */
const summaries = new Map<string, { ts: number; Usat: number }>()
export function switchSummary(IB1: number, IB2: number, baker = false) {
  const k = key(IB1, IB2, baker)
  let s = summaries.get(k)
  if (!s) {
    const r = cache.get(k) ?? switching(IB1, IB2, baker)
    s = { ts: r.ts, Usat: r.Usat }
    summaries.set(k, s)
  }
  return s
}

/** 默认驱动（I_B1 = I_B2 = 1 A），常驻 */
export const SW_DEF = switching(SW.IB1, SW.IB2)

/** 时刻 t 的帧（相邻两帧线性插值） */
export function frameAt(r: SwResult, t: number): SwFrame {
  const F = r.frames
  if (t <= F[0].t) return F[0]
  if (t >= F[F.length - 1].t) return F[F.length - 1]
  const dt = F[1].t - F[0].t
  const k = Math.min(F.length - 2, Math.floor((t - F[0].t) / dt))
  const a = F[k]
  const b = F[k + 1]
  const f = (t - a.t) / (b.t - a.t)
  const mix = (x: number, y: number) => x + (y - x) * f
  return { t, ib: f < 0.5 ? a.ib : b.ib, iL: mix(a.iL, b.iL), Ube: mix(a.Ube, b.Ube), Ic: mix(a.Ic, b.Ic), Uce: mix(a.Uce, b.Uce), Q: mix(a.Q, b.Q), QF: mix(a.QF, b.QF), QC: mix(a.QC, b.QC), Irec: mix(a.Irec, b.Irec), p0: mix(a.p0, b.p0), pW: mix(a.pW, b.pW), Ubci: mix(a.Ubci, b.Ubci) }
}

/** 两个时间窗（s）：开通 [0, ON_W]；关断从关断时刻前 0.2 µs 起 OFF_W */
export const ON_W = 1.0e-6
export const OFF_PRE = 0.2e-6
export const OFF_W = 2.6e-6

/** 游标 s ∈ [0, 1] → 时刻：前 35 % 走开通窗，后 65 % 走关断窗（中间导通的十几微秒略去） */
export const S_ON = 0.35
export function timeOf(s: number, tOff = SW.Ton) {
  return s < S_ON ? (s / S_ON) * ON_W : tOff - OFF_PRE + ((s - S_ON) / (1 - S_ON)) * OFF_W
}

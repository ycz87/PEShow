// 1.7 SiC 肖特基二极管用到的数据：示例 SiC 肖特基与示例 PiN 的关断（手册测法，随结温）、正向压降随温度。
// 都来自模型（sic.ts、schottky.ts、pinTransient.ts）
import { pinMat } from '../../engine/physics/pin'
import { recoveryDidt, turnOff, type PinRecoveryDidt } from '../../engine/physics/pinTransient'
import { offParamsSky, turnOffSchottky } from '../../engine/physics/schottky'
import { SIC } from '../../engine/physics/sic'
import { toSeries, type Series } from './dynWaves'

/**
 * 关断的测试条件：与 1.4 的手册测法相同（30 A、600 V、500 A/µs、杂散电感 50 nH）。
 * 回路电阻 Rs = 1 Ω 只用在 SiC 一侧（让 LC 振荡衰减，示意，同 1.6）；PiN 一侧沿用 1.4 的模型，不加
 */
export const SIC_OFF = { IF: SIC.IF, UR: 600, didt: 500e6, Ls: 50e-9, Rs: 1 }
export const T_SIC_OFF = 0.25e-6
/** 温度滑块的几档（°C） */
export const SIC_TEMPS = [25, 50, 75, 100, 125]

export interface SicOff {
  tC: number
  sic: Series
  /** SiC 第一个反向脉冲的参数（越界或不完整时为 null，页面的工况下不会出现） */
  rs: NonNullable<ReturnType<typeof offParamsSky>>
  pin: Series
  rp: PinRecoveryDidt
}

const offCache = new Map<number, SicOff>()

/** 某一结温下两只二极管的关断（每档第一次用到时算，PiN 约 40 ms）后缓存 */
export function sicOff(tC: number): SicOff {
  const hit = offCache.get(tC)
  if (hit) return hit
  const w = turnOffSchottky(SIC, SIC_OFF, T_SIC_OFF, 0.5e-9, tC)
  const rs = offParamsSky(w)
  // 页面的工况是固定的：越界或脉冲不完整说明参数改坏了，开发时就报错
  if (!rs) throw new Error('1.7 关断工况越出示例 SiC 肖特基模型的适用范围')
  const pin = toSeries(turnOff({ UR: SIC_OFF.UR, didt: SIC_OFF.didt, Ls: SIC_OFF.Ls, m: pinMat(tC) }, T_SIC_OFF, 1e-9, 'didt'))
  const out = { tC, sic: { t: w.t, i: w.i, u: w.u }, rs, pin, rp: recoveryDidt(pin.t, pin.i, pin.u) }
  offCache.set(tC, out)
  return out
}

/** 结电容从零偏充到反向电压 U 要转移的静态电荷（C）：对应手册的电容电荷 Q_C */
export const sicQc = (U: number, tC = 25) => (SIC.chargeAt(U, tC) - SIC.chargeAt(0, tC)) * SIC.A

/** 正向特性的范围：0–60 A（额定 30 A 的 2 倍）、0–3.2 V（175 °C、60 A 约 3.09 V） */
export const SIC_FWD = { iMax: 60, uMax: 3.2 }
export const T_SIC = { min: 25, max: 175 }

/** U_F–I_F 曲线（电流从 0.2 A 到 iMax） */
export function sicFwdCurve(tC: number, n = 60) {
  const pts: { i: number; u: number }[] = []
  for (let k = 0; k < n; k++) {
    const i = 0.2 + ((SIC_FWD.iMax - 0.2) * k) / (n - 1)
    pts.push({ i, u: SIC.forward(i, tC).U })
  }
  return pts
}

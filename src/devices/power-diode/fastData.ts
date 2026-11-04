// 1.5 快恢复二极管用到的数据：寿命 τ 对正向压降、存储电荷与关断（手册测法，500 A/µs）的影响，
// 以及"弱阳极 + 较长寿命"的载流子分布（软恢复的思路）。都来自 1.1 的稳态模型与 1.4 的瞬态模型
import { PIN, forward, pinMat, seriesR } from '../../engine/physics/pin'
import { recoveryDidt, turnOff, type PinFrame, type PinRecoveryDidt } from '../../engine/physics/pinTransient'
import { toSeries, type Series } from './dynWaves'

/** 寿命滑块的几档（s）；0.2 µs 是示例 PiN */
export const TAUS = [0.1e-6, 0.2e-6, 0.5e-6, 1e-6, 2e-6]
export const TAU_REF = 0.2e-6

/** 30 A、25 °C 稳态：端电压（芯片 + 串联电阻，与 1.3 一致）、存储电荷、W/(2L_a) 与载流子分布 */
export function steady(tau: number, gamma = 1) {
  const m = pinMat(25, tau)
  const J = PIN.IF / PIN.A
  const f = forward(J, { m, gamma })
  const frame: PinFrame = { t: 0, i: PIN.IF, u: f.U, xL: 0, p: Float32Array.from(f.p) }
  return {
    tau,
    U: f.U + seriesR() * PIN.IF,
    QF: f.Q * PIN.A,
    ratio: PIN.W / (2 * f.La),
    frame,
    x: Float32Array.from(f.x),
  }
}

/** 折中曲线：τ 从 0.06 µs 到 3 µs（对数均匀），每点给出 Q_F（C）与端电压 U_F（V） */
export function tradeoff(n = 40) {
  const pts: { tau: number; QF: number; U: number }[] = []
  for (let k = 0; k < n; k++) {
    const tau = 0.06e-6 * (3e-6 / 0.06e-6) ** (k / (n - 1))
    const s = steady(tau)
    pts.push({ tau, QF: s.QF, U: s.U })
  }
  return pts
}

export interface OffAtTau {
  s: Series
  r: PinRecoveryDidt
}

const offCache = new Map<number, OffAtTau>()

/** 手册测法（30 A、600 V、500 A/µs、L_σ 50 nH、25 °C）下的关断，每档寿命算一次（约 0.1–0.2 s）后缓存 */
export function offAt(tau: number): OffAtTau {
  const hit = offCache.get(tau)
  if (hit) return hit
  const w = turnOff({ m: pinMat(25, tau) }, 0.7e-6, 1e-9, 'didt')
  const s = toSeries(w)
  const out = { s, r: recoveryDidt(s.t, s.i, s.u) }
  offCache.set(tau, out)
  return out
}

/** 软恢复的思路：弱阳极（注入效率 γ = 0.35）+ 较长的体寿命（0.5 µs），存储电荷与示例 PiN 相近，分布倒过来 */
export const SOFT_DESIGN = { gamma: 0.35, tau: 0.5e-6 }

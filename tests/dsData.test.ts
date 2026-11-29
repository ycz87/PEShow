// 1.8 数据手册与选型：手册公式之间的自洽，以及例子（600 V、20 A、δ 0.5、20 kHz、壳温 100 °C）的数值
import { describe, expect, it } from 'vitest'
import {
  EX, SICD, STTH, fLimitStth, irmAt, lossSic, lossStth, qrrAt, sineRatingNeeded, squareAvg, squareRms, voltClass,
} from '../src/devices/power-diode/dsData'

describe('手册数据自洽', () => {
  it('STTH3012：额定 30 A（δ 0.5 方波、T_C 135 °C）时损耗 × 热阻 ≈ T_jmax − T_C', () => {
    const P = STTH.U0 * 30 + STTH.r * squareRms(60, 0.5) ** 2
    // 方波幅值 60 A、δ 0.5：平均 30 A
    expect(squareAvg(60, 0.5)).toBe(30)
    expect(STTH.IFAV_TC + P * STTH.Rth).toBeGreaterThan(165)
    expect(STTH.IFAV_TC + P * STTH.Rth).toBeLessThan(180)
  })
  it('STPSC20H12：额定 20 A 直流、T_C 150 °C 时 ≈ T_jmax；公式在 20 A 时等于 150 °C 最大压降 2.25 V', () => {
    const P = SICD.U0 * 20 + SICD.r * 20 * 20
    expect(SICD.IFAV_TC + P * SICD.Rth).toBeGreaterThan(170)
    expect(SICD.IFAV_TC + P * SICD.Rth).toBeLessThan(180)
    expect(SICD.U0 + SICD.r * 20).toBeCloseTo(2.25, 2)
  })
  it('曲线读数：表 4 的 Q_rr 5.7 µC、I_RM 25 A（标 60 A）与 30 A 的曲线吻合，60 A 的 I_RM 曲线约 30 A', () => {
    expect(qrrAt(30)).toBeCloseTo(5.7e-6, 7)
    expect(Math.abs(irmAt(30) - 25)).toBeLessThan(1)
    expect(irmAt(60)).toBeGreaterThan(28)
  })
  it('插值越界报错', () => {
    expect(() => qrrAt(40)).toThrow()
  })
})

describe('选型', () => {
  it('方波 20 A、δ 0.5：平均 10 A、有效值 14.1 A；按正弦半波定义需 13.5–18 A', () => {
    expect(squareAvg(20, 0.5)).toBe(10)
    expect(squareRms(20, 0.5)).toBeCloseTo(14.14, 2)
    const n = sineRatingNeeded(squareRms(20, 0.5))
    expect(n.lo).toBeCloseTo(13.5, 1)
    expect(n.hi).toBeCloseTo(18.0, 1)
  })
  it('耐压分档：600 V 是 2 倍、800 V 是 1.5 倍', () => {
    expect(voltClass(600).cls).toBe('ample')
    expect(voltClass(800).cls).toBe('dc')
    expect(voltClass(900).cls).toBe('tight')
    expect(voltClass(1200).cls).toBe('over')
    expect(voltClass(1190).cls).toBe('tight')
  })
})

describe('损耗与结温（20 kHz）', () => {
  const s = lossStth(20e3)
  const c = lossSic()
  it('STTH3012：导通 18.4 W，恢复 27–38 W，结温约 124–130 °C', () => {
    expect(s.cond).toBeCloseTo(18.4, 1)
    expect(qrrAt(EX.IL)).toBeCloseTo(4.57e-6, 8)
    expect(s.rec.lo).toBeCloseTo(27.4, 0)
    expect(s.rec.hi).toBeCloseTo(38.4, 0)
    expect(s.rev).toBeLessThan(0.1)
    expect(s.tj.lo).toBeCloseTo(124.3, 0)
    expect(s.tj.hi).toBeCloseTo(130.1, 0)
    // 20 kHz 时恢复损耗已超过导通损耗
    expect(s.rec.lo).toBeGreaterThan(s.cond)
  })
  it('STPSC20H12：导通 22.5 W，反向损耗上限 0.24 W，结温约 112 °C', () => {
    expect(c.cond).toBeCloseTo(22.5, 1)
    expect(c.rev).toBeCloseTo(0.24, 2)
    expect(c.tj.lo).toBeCloseTo(112.5, 0)
  })
  it('STTH3012 按 k = 0.7 在约 64 kHz 到 175 °C（k = 0.5 时约 90 kHz）', () => {
    const f = fLimitStth()
    expect(f).toBeGreaterThan(60e3)
    expect(f).toBeLessThan(68e3)
    expect(lossStth(f).tj.hi).toBeCloseTo(STTH.TjMax, 6)
    const f5 = fLimitStth(0.5)
    expect(f5).toBeGreaterThan(86e3)
    expect(f5).toBeLessThan(94e3)
    expect(lossStth(f5).tj.lo).toBeCloseTo(STTH.TjMax, 6)
  })
})

import { describe, it, expect } from 'vitest'
import { SOFT_DESIGN, TAU_REF, offAt, steady, tradeoff } from '../src/devices/power-diode/fastData'

describe('1.5 寿命与折中（30 A、25 °C）', () => {
  it('示例 PiN（τ = 0.2 µs）：端电压 1.77 V（与 1.3 一致），Q_F = 6 µC，W/(2L_a) ≈ 3.2', () => {
    const s = steady(TAU_REF)
    expect(s.U).toBeCloseTo(1.77, 1)
    expect(s.QF).toBeCloseTo(6e-6, 7)
    expect(s.ratio).toBeGreaterThan(3)
    expect(s.ratio).toBeLessThan(3.3)
  })
  it('拐点：τ 0.1 µs 时 U_F 猛增到 3.5 V 以上；τ 从 2 µs 到 0.5 µs，U_F 只增约 0.1 V', () => {
    expect(steady(0.1e-6).U).toBeGreaterThan(3.5)
    const d = steady(0.5e-6).U - steady(2e-6).U
    expect(d).toBeGreaterThan(0.05)
    expect(d).toBeLessThan(0.15)
  })
  it('折中曲线单调：存储电荷越少，U_F 越大（在 0.06–1 µs 范围）', () => {
    const t = tradeoff().filter((p) => p.tau <= 1e-6)
    for (let k = 1; k < t.length; k++) {
      expect(t[k].QF).toBeGreaterThan(t[k - 1].QF)
      expect(t[k].U).toBeLessThan(t[k - 1].U)
    }
  })
  it('关断（手册测法）：寿命越长，I_RM、t_rr、Q_rr 越大', () => {
    const a = offAt(0.2e-6).r
    const b = offAt(1e-6).r
    expect(b.IRM).toBeGreaterThan(a.IRM)
    expect(b.trr).toBeGreaterThan(a.trr)
    expect(b.Qrr).toBeGreaterThan(a.Qrr)
  })
})

describe('1.5 软恢复的分布', () => {
  it('弱阳极 + 较长寿命：分布倒过来（阳极侧少、阴极侧多），存储电荷相近，U_F 更低', () => {
    const A = steady(TAU_REF)
    const B = steady(SOFT_DESIGN.tau, SOFT_DESIGN.gamma)
    const n = B.frame.p.length
    expect(A.frame.p[0]).toBeGreaterThan(A.frame.p[n - 1])
    expect(B.frame.p[0]).toBeLessThan(B.frame.p[n - 1])
    expect(Math.abs(B.QF / A.QF - 1)).toBeLessThan(0.15)
    expect(B.U).toBeLessThan(A.U)
  })
})

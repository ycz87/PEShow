import { describe, it, expect } from 'vitest'
import { CMP, EC, IDEAL, SIC, crossSic, fieldAt } from '../src/engine/physics/sic'
import { SKY, schottky, SI_MAT, munSiC } from '../src/engine/physics/schottky'
import { SKY_SIM, SkySim } from '../src/engine/physics/skySim'
import { SIC_OFF, sicOff, sicQc } from '../src/devices/power-diode/sicData'

describe('1.7 的 1200 V 理想设计（Si 0.25、4H-SiC 2.5 MV/cm）', () => {
  it('漂移区：Si ≈ 1.7×10¹⁴、96 µm；SiC ≈ 1.4×10¹⁶、9.6 µm；掺杂约 83 倍', () => {
    expect(IDEAL.si.ND).toBeCloseTo(1.68e14, -12)
    expect(IDEAL.si.W * 1e4).toBeCloseTo(96, 6)
    expect(IDEAL.sic.ND).toBeCloseTo(1.4e16, -14)
    expect(IDEAL.sic.W * 1e4).toBeCloseTo(9.6, 6)
    expect(IDEAL.sic.ND / IDEAL.si.ND).toBeCloseTo(82.9, 0)
  })
  it('1200 V 时两个峰值正好等于各自的临界场强，耗尽层刚好到 N⁺；电场三角形面积 = 电压', () => {
    for (const k of ['si', 'sic'] as const) {
      const d = CMP[k]
      expect(d.field(1200) / EC[k]).toBeCloseTo(1, 2)
      expect(d.depletion(1200) / d.W).toBeCloseTo(1, 2)
      // 数值积分 ∫E dx = U + U_bi
      const n = 400
      let s = 0
      for (let i = 0; i < n; i++) s += fieldAt(d, ((i + 0.5) / n) * d.W, 600) * (d.W / n)
      expect(s / (600 + d.ubi())).toBeCloseTo(1, 2)
    }
  })
  it('单极型比电阻：Si ≈ 0.25 Ω·cm²，SiC ≈ 0.45 mΩ·cm²，约 1/570；100 A/cm² 时漂移区 25 V 对 0.045 V', () => {
    expect(IDEAL.si.Ron).toBeCloseTo(0.254, 2)
    expect(IDEAL.sic.Ron * 1e3).toBeCloseTo(0.449, 2)
    const r = IDEAL.si.Ron / IDEAL.sic.Ron
    expect(r).toBeGreaterThan(550)
    expect(r).toBeLessThan(580)
    expect(CMP.si.forward(30).Ud).toBeCloseTo(25.4, 0)
    expect(CMP.sic.forward(30).Ud).toBeCloseTo(0.045, 3)
    expect(munSiC(1e14)).toBeGreaterThan(1100)
  })
})

describe('1.7 示例 SiC 肖特基（1200 V / 30 A，0.16 cm²，qφ_B = 1.2 eV）', () => {
  it('30 A：25 °C 1.35 V（校准），150 °C 约 1.78 V（STPSC10H12 典型 1.75 V）；交点约 8–10 A，额定电流为正温度系数', () => {
    expect(SIC.forward(30).U).toBeCloseTo(1.35, 2)
    expect(SIC.forward(30, 150).U).toBeGreaterThan(1.7)
    expect(SIC.forward(30, 150).U).toBeLessThan(1.85)
    const c = crossSic(150)!
    expect(c).toBeGreaterThan(7)
    expect(c).toBeLessThan(11)
    expect(SIC.forward(3, 150).U).toBeLessThan(SIC.forward(3, 25).U)
  })
  it('穿通型：约 465 V 碰到 N⁺；之后按平板电容，电荷与电压互为反函数；800 V 电容约 137 pF（STPSC10H12 × 3 = 141 pF）', () => {
    expect(SIC.uPunch).toBeGreaterThan(440)
    expect(SIC.uPunch).toBeLessThan(490)
    for (const U of [100, 465, 800, 1100]) expect(-SIC.uOfCharge(SIC.chargeAt(U))).toBeCloseTo(U, 6)
    const C800 = (SIC.eps * SIC.A) / SIC.W
    expect(C800 * 1e12).toBeCloseTo(137, -1)
  })
  it('电容电荷：800 V 约 0.17 µC（STPSC10H12 的 57 nC × 3）；几乎不随温度变化', () => {
    expect(sicQc(800) * 1e9).toBeGreaterThan(160)
    expect(sicQc(800) * 1e9).toBeLessThan(180)
    expect(Math.abs(sicQc(600, 125) / sicQc(600) - 1)).toBeLessThan(0.01)
  })
  it('关断（30 A、600 V、500 A/µs）：SiC 的反向电荷 ≈ 充到 U_RM 的静态电荷，25→125 °C 变化 < 1 %；PiN 的 Q_rr 是它的 10 倍以上并随温度增大', () => {
    const a = sicOff(25)
    const b = sicOff(125)
    expect(Math.abs(a.rs.Qc / sicQc(a.rs.URM) - 1)).toBeLessThan(0.03)
    expect(Math.abs(b.rs.Qc / a.rs.Qc - 1)).toBeLessThan(0.01)
    expect(a.rs.URM).toBeLessThan(1200)
    expect(a.rp.Qrr / a.rs.Qc).toBeGreaterThan(10)
    expect(b.rp.Qrr).toBeGreaterThan(1.5 * a.rp.Qrr)
    expect(SIC_OFF.UR).toBe(600)
  })
})

describe('通用肖特基模型：1.6 的示例不变', () => {
  it('SKY 与按同样参数新建的器件一致', () => {
    const d = schottky({ mat: SI_MAT, BV: SKY.BV, ND: SKY.ND, W: SKY.W, A: SKY.A, IF: 30, phiB: 0.75, Rsub: 0 })
    expect(d.forward(30).U).toBe(SKY.forward(30).U)
    expect(d.reverse(150, 125)).toBe(SKY.reverse(150, 125))
  })
})

describe('1.7 对比舞台（SkySim，同一把尺）', { timeout: 30000 }, () => {
  const run = (s: SkySim, sec: number) => {
    for (let k = 0; k < sec * 30; k++) s.step(1 / 30)
  }
  const geo = (k: 'si' | 'sic', base: number) => ({ dev: CMP[k], drift: CMP[k].W / CMP.si.W, base, F0: 0.2, eRef: EC.sic, level: 1 })
  it('SiC 的器件画短：N⁻ 占舞台的比例与真实厚度成比例；反偏 1200 V 时两边都几乎全耗尽', () => {
    const si = new SkySim(SKY_SIM.HEAVY, geo('si', 12))
    const sic = new SkySim(SKY_SIM.HEAVY, geo('sic', 100))
    expect(si.span).toBe(1)
    expect((sic.wn * sic.span) / (si.wn * si.span)).toBeCloseTo(0.1, 6)
    for (const s of [si, sic]) {
      s.setBias({ mode: 'reverse', urev: 1200, current: 0, tC: 25 })
      run(s, 6)
      expect(s.w / s.wn).toBeGreaterThan(0.95)
    }
  })
  it('卡顿或 2× 播放（一帧超过 1/20 s）时，两个舞台的仿真时钟仍然一致', () => {
    const si = new SkySim(SKY_SIM.HEAVY, geo('si', 12))
    const sic = new SkySim(SKY_SIM.HEAVY, geo('sic', 100))
    for (let k = 0; k < 10; k++) {
      si.step(2 / 30)
      sic.step(2 / 30)
    }
    expect(sic.t).toBeCloseTo(si.t, 9)
  })
  it('正偏 30 A：两边外电路的电子流相近（同样的电流）', () => {
    const flow = (s: SkySim) => {
      s.setBias({ mode: 'forward', urev: 0, current: 30, tC: 25 })
      run(s, 8)
      s.resetCounters()
      run(s, 20)
      return s.counts.inK
    }
    const a = flow(new SkySim(SKY_SIM.HEAVY, geo('si', 12)))
    const b = flow(new SkySim(SKY_SIM.HEAVY, geo('sic', 100)))
    expect(a).toBeGreaterThan(100)
    expect(b / a).toBeGreaterThan(0.6)
    expect(b / a).toBeLessThan(1.6)
  })
})

import { describe, it, expect } from 'vitest'
import { SKY, builtInSky, depletionSky, forwardSky, imageLowering, offParamsSky, reverseSky, skyAtBV, turnOffSky } from '../src/engine/physics/schottky'
import { SKY_SIM, SkySim } from '../src/engine/physics/skySim'
import { SKY_OFF, T_SKY_OFF, bvCross, pinAtBV, skyOff } from '../src/devices/power-diode/skyData'

describe('1.6 示例肖特基（200 V、0.3 cm²、φ_B = 0.75 eV）', () => {
  it('漂移区按 200 V 设计：N_D ≈ 1.7×10¹⁵、W ≈ 12.5 µm；U_bi ≈ 0.50 V', () => {
    expect(SKY.ND).toBeGreaterThan(1.6e15)
    expect(SKY.ND).toBeLessThan(1.8e15)
    expect(SKY.W * 1e4).toBeCloseTo(12.5, 0)
    expect(builtInSky()).toBeCloseTo(0.5, 1)
  })
  it('30 A、25 °C：U_F ≈ 0.79 V = 坎 0.45 V + 漂移区 0.34 V（与 STPS60SM200C 典型值 0.79 V 相当）', () => {
    const f = forwardSky(30)
    expect(f.U).toBeCloseTo(0.79, 2)
    expect(f.Ub).toBeCloseTo(0.455, 2)
    expect(f.Ud).toBeCloseTo(0.338, 2)
  })
  it('漏电流：200 V、125 °C 约 10 mA 量级（手册最大 13 mA）；25 → 125 °C 增大上千倍', () => {
    const r125 = reverseSky(200, 125)
    expect(r125).toBeGreaterThan(5e-3)
    expect(r125).toBeLessThan(15e-3)
    expect(r125 / reverseSky(200, 25)).toBeGreaterThan(1000)
    // 镜像力：反压越高漏电流越大
    expect(imageLowering(200)).toBeGreaterThan(imageLowering(10))
    expect(reverseSky(200)).toBeGreaterThan(reverseSky(10))
    // 零偏：两个方向的热发射相抵，净漏电为零
    expect(reverseSky(0)).toBe(0)
    expect(reverseSky(0, 150)).toBe(0)
  })
  it('耐压–压降：肖特基与 PiN 约在 200 V 交叉；600 V 时肖特基超过 5 V，PiN 仍不到 1 V', () => {
    const cx = bvCross()
    expect(cx).toBeGreaterThan(190)
    expect(cx).toBeLessThan(240)
    expect(skyAtBV(600).U).toBeGreaterThan(5)
    expect(pinAtBV(600)).toBeLessThan(1)
  })
  it('关断（60 V、500 A/µs）：肖特基反向电荷只有几十 nC，与静态的耗尽层电荷同量级；PiN 的 Q_rr 是它的 20 倍以上；电压峰值不超过耐压', () => {
    const d = skyOff()
    expect(d.rs.Qc).toBeGreaterThan(0.7 * d.dep.Q)
    expect(d.rs.Qc).toBeLessThan(2 * d.dep.Q)
    expect(d.rp.Qrr / d.rs.Qc).toBeGreaterThan(20)
    expect(d.rp.IRM).toBeGreaterThan(4 * d.rs.IRM)
    expect(d.rs.URM).toBeLessThan(SKY.BV * 0.75)
    expect(depletionSky(SKY_OFF.UR)).toBeLessThan(SKY.W)
  })
  it('越界与不完整的波形：反压 103 V 时峰值超过 200 V，标出 overBV；截短到没有完整脉冲时参数为 null', () => {
    const over = turnOffSky({ ...SKY_OFF, UR: 103 }, T_SKY_OFF)
    expect(over.overBV).toBe(true)
    expect(offParamsSky(turnOffSky(SKY_OFF, 70e-9))).toBeNull()
    expect(offParamsSky(turnOffSky(SKY_OFF, 25e-9))).toBeNull()
    const ok = turnOffSky(SKY_OFF, T_SKY_OFF)
    expect(ok.overBV || ok.punched).toBe(false)
    expect(offParamsSky(over)).toBeNull()
    // 边界：恰好回到 0 算回零；没有负电流不算脉冲
    const wave = (i: number[]) => ({ t: Float64Array.from(i, (_, k) => k), i: Float64Array.from(i), u: new Float64Array(i.length), overBV: false, punched: false })
    expect(offParamsSky(wave([1, -1, 0]))?.Qc).toBeCloseTo(0.75, 6)
    expect(offParamsSky(wave([1, 0, 0, 1]))).toBeNull()
    expect(offParamsSky(wave([-1, -1, 1]))).toBeNull()
  })
  it('第一个反向脉冲的电荷 = 耗尽层从零偏充到电压峰值 U_RM 的静态电荷（页面说明的依据）', () => {
    const d = skyOff()
    expect(Math.abs(d.rs.Qc - d.dep.Qpeak) / d.dep.Qpeak).toBeLessThan(0.03)
    expect(d.rs.Qc).toBeGreaterThan(d.dep.Q)
  })
})

describe('1.6 粒子舞台（第 0 章 PnSim 的子类，只有电子）', { timeout: 30000 }, () => {
  const run = (s: SkySim, sec: number) => {
    for (let k = 0; k < sec * 30; k++) s.step(1 / 30)
  }
  it('零偏：净电流约为零；没有空穴', () => {
    const s = new SkySim()
    run(s, 5)
    s.resetCounters()
    run(s, 20)
    expect(Math.abs(s.counts.outA)).toBeLessThan(6)
    expect(s.holes.count).toBe(0)
  })
  it('重新接触：形成过程中外电路不进不出，金属多出的电子 = N⁻ 少掉的；"重新开始"清零漏电计数', () => {
    const s = new SkySim()
    // 按位置数电子（census 要到下一步才更新）
    const where = () => {
      const E = s.electrons
      const c = { m: 0, n: 0, k: 0 }
      for (let i = 0; i < E.cap; i++) if (E.alive[i]) E.x[i] < SKY_SIM.XM ? c.m++ : E.x[i] < SKY_SIM.XK ? c.n++ : c.k++
      return c
    }
    s.beginContact()
    s.reset()
    const a = where()
    run(s, 3)
    const b = where()
    expect(s.counts.outA).toBe(0)
    expect(s.counts.inK).toBe(0)
    expect(b.k).toBe(a.k)
    expect(b.m - a.m).toBe(a.n - b.n)
    // 3 s 内金属多出的电子 400 次实测为 2–6 个（出现过 1 次 2 个）
    expect(b.m - a.m).toBeGreaterThan(1)
    s.setBias({ mode: 'reverse', urev: 200, current: 0, tC: 150 })
    run(s, 10)
    expect(s.emitted).toBeGreaterThan(0)
    s.reset()
    expect(s.emitted).toBe(0)
  })
  it('正偏：外电路电流随电流滑块增大（5 A → 30 A 至少 3 倍）', () => {
    const s = new SkySim()
    const flow = (I: number) => {
      s.setBias({ mode: 'forward', urev: 0, current: I, tC: 25 })
      run(s, 8)
      s.resetCounters()
      run(s, 20)
      return s.counts.inK
    }
    const a = flow(5)
    const b = flow(30)
    expect(b).toBeGreaterThan(3 * a)
  })
  it('反偏：耗尽层展宽，N⁻ 中性区几乎没有电子；高温时金属翻回的电子多得多', () => {
    const s = new SkySim()
    s.setBias({ mode: 'reverse', urev: 200, current: 0, tC: 25 })
    run(s, 8)
    expect(s.depletion[1]).toBeGreaterThan(0.8)
    s.resetCounters()
    run(s, 20)
    const cold = s.emitted
    s.setBias({ mode: 'reverse', urev: 200, current: 0, tC: 125 })
    s.resetCounters()
    run(s, 20)
    expect(s.emitted).toBeGreaterThan(5 * Math.max(1, cold))
  })
})

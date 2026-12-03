import { describe, expect, it } from 'vitest'
import { BJT, R_C, U_CBO, U_CEO, W_AT_BV, epiCharge, epiCurrent, gainAt, pointIb, quasiEdge, satEdge, uceAt } from '../src/engine/physics/bjt'
import { LINE, cjc, switching } from '../src/engine/physics/bjtSwitch'
import { DS, blockCurve, blockResidual, blockVoltage, gainCurves, holeProfile, regionOf } from '../src/devices/power-bjt/staticData'
import { DC_EDGES, FIG6_DC, IC_MAX, P_THERMAL, RBSOA, SB, dcLimit, insideRbsoa, rbsoaCheck, rbsoaCurrent, sbInit, sbLimit, sbLoop, sbResidual, sbStep, soaLimit, trajectory } from '../src/devices/power-bjt/soaData'
import { darlington, darlingtonSat, single } from '../src/devices/power-bjt/darlington'

describe('示例功率 BJT 的稳态模型（2.3）', () => {
  it('N⁻ 的设计：平行平面击穿约 740 V、非穿通；U_CEO ≈ 0.6 U_CBO', () => {
    expect(U_CBO).toBeGreaterThan(720)
    expect(U_CBO).toBeLessThan(760)
    expect(W_AT_BV).toBeLessThan(BJT.WC)
    expect(U_CEO / U_CBO).toBeCloseTo(0.6, 1)
    expect(R_C).toBeCloseTo(1.5, 1)
  })

  it('集电结电容与 MJE13007 手册图 5 的 C_ob 同一量级（10 V 约 90 pF、100 V 约 30 pF）', () => {
    expect(cjc(10) * 1e12).toBeGreaterThan(70)
    expect(cjc(10) * 1e12).toBeLessThan(110)
    expect(cjc(100) * 1e12).toBeGreaterThan(22)
    expect(cjc(100) * 1e12).toBeLessThan(38)
  })

  it('Kull：两端都反偏时 N⁻ 就是电阻 R_C；存储电荷为零', () => {
    expect(epiCurrent(-2, -9.5)).toBeCloseTo(7.5 / R_C, 6)
    expect(epiCharge(-2, -9.5, 7.5 / R_C)).toBeLessThan(1e-15)
  })

  it('h_FE（U_CE = 5 V）与手册典型曲线相差不超过 25 %，大电流时下降', () => {
    for (const [I, d] of DS.hfe) expect(Math.abs(gainAt(I, 5).hFE / d - 1)).toBeLessThan(0.25)
    expect(gainAt(8, 5).hFE).toBeLessThan(gainAt(1, 5).hFE / 2)
  })

  it('U_CE(sat)（I_C/I_B = 5）在 1–8 A 与手册典型曲线相差不超过 35 %', () => {
    for (const [I, d] of DS.vsat.filter(([i]) => i >= 1 && i <= 8)) {
      const p = uceAt(I, I / 5)
      expect(p).not.toBeNull()
      expect(Math.abs(p!.Uce / d - 1)).toBeLessThan(0.35)
    }
  })

  it('工作区：I_B 固定时随 U_CE 下降依次为放大、准饱和、饱和；分界线有序', () => {
    const ib = 0.35
    expect(regionOf(pointIb(ib, 18), ib)).toBe('active')
    expect(regionOf(pointIb(ib, 4), ib)).toBe('quasi')
    expect(regionOf(pointIb(ib, 0.4), ib)).toBe('sat')
    for (const I of [1, 3, 5, 8]) expect(satEdge(I)).toBeLessThan(quasiEdge(I))
    // 5 A 时进入准饱和约在 U_CE = 8.8 V（讲解文字）
    expect(quasiEdge(5)).toBeCloseTo(8.8, 0)
  })

  it('N⁻ 的空穴分布：准饱和时只调制靠基区的一段，饱和时铺满 N⁻', () => {
    const q = holeProfile(pointIb(0.35, 4))
    expect(q[q.length - 1].x).toBeLessThan(BJT.WC * 0.999)
    const s = holeProfile(pointIb(0.35, 0.4))
    expect(s[s.length - 1].x).toBeCloseTo(BJT.WC, 6)
    expect(s[s.length - 1].p).toBeGreaterThan(BJT.NC)
  })

  it('阻断（10 mA）：U_CBO ≈ U_CEX ≈ U_CES > U_CER > U_CEO；曲线按电流取点，回扫连续', () => {
    const v = { cex: blockVoltage('cex'), ces: blockVoltage('ces'), cer: blockVoltage('cer'), ceo: blockVoltage('ceo') }
    expect(v.cex).toBeCloseTo(U_CBO, 0)
    expect(Math.abs(v.ces - v.cex)).toBeLessThan(1)
    expect(v.cer).toBeLessThan(v.ces - 20)
    expect(v.ceo).toBeLessThan(v.cer)
    expect(v.ceo).toBeCloseTo(U_CEO, 0)
    // 各接法、各电流的根都解得准（残差相对值 < 1e-9），而且严格小于 U_CBO
    for (const c of ['cex', 'ces', 'cer', 'ceo'] as const) for (const I of [1e-6, 1e-2, 1]) {
      const r = blockResidual(c, I)
      expect(r.rel).toBeLessThan(1e-9)
      expect(r.U).toBeLessThan(U_CBO)
    }
    // 经 100 Ω：先升到接近 U_CBO，电流大了折回到接近 U_CEO
    const cer = blockCurve('cer')
    expect(Math.max(...cer.map(([u]) => u))).toBeGreaterThan(0.99 * U_CBO)
    expect(cer[cer.length - 1][0]).toBeLessThan(1.05 * U_CEO)
    // 回扫段（10 µA 以上）相邻两点的电压不跳变
    for (let k = 1; k < cer.length; k++) if (cer[k - 1][1] > 1e-5) expect(Math.abs(cer[k][0] - cer[k - 1][0])).toBeLessThan(40)
  })

  it('增益曲线一次算完不超过 0.5 s（页面加载时算）', () => {
    const t0 = performance.now()
    gainCurves()
    expect(performance.now() - t0).toBeLessThan(500)
  })
})

describe('开关过程（2.4，电荷控制模型）', () => {
  it('负载线上 Q 单调增、I_C 不超过 U_CC/R_L', () => {
    for (let k = 1; k < LINE.length; k++) expect(LINE[k].Q).toBeGreaterThanOrEqual(LINE[k - 1].Q)
    expect(LINE[LINE.length - 1].Ic).toBeLessThanOrEqual(125 / 25 + 1e-9)
  })

  it('默认驱动（1 A / 1 A）：四个开关时间与手册典型值同一量级，t_s 最长', () => {
    const r = switching()
    expect(r.Ics).toBeCloseTo(4.98, 1)
    expect(r.tOff).toBeCloseTo(25e-6, 9)
    expect(r.td * 1e9).toBeGreaterThan(8)
    expect(r.td * 1e9).toBeLessThan(60)
    expect(r.tr * 1e6).toBeGreaterThan(0.2)
    expect(r.tr * 1e6).toBeLessThan(1.5)
    expect(r.ts * 1e6).toBeGreaterThan(0.8)
    expect(r.ts * 1e6).toBeLessThan(3)
    expect(r.tf * 1e6).toBeGreaterThan(0.1)
    expect(r.tf * 1e6).toBeLessThan(0.7)
    expect(r.ts).toBeGreaterThan(Math.max(r.tr, r.tf))
    // 存储电荷主要在 N⁻
    expect(r.QCon / r.Qon).toBeGreaterThan(0.6)
  })

  it('驱动的取舍：过驱动越深 t_s 越长、压降越低；反向电流越大 t_s 越短；贝克钳位缩短 t_s、过驱动时也只略增', () => {
    const a = switching(1, 1)
    const b = switching(2, 1)
    expect(b.ts).toBeGreaterThan(a.ts)
    expect(b.Usat).toBeLessThan(a.Usat)
    expect(switching(1, 2).ts).toBeLessThan(a.ts)
    expect(switching(1, 0).ts).toBeGreaterThan(2 * a.ts)
    const c1 = switching(1, 1, true)
    const c2 = switching(2, 1, true)
    expect(c1.ts).toBeLessThan(0.8 * a.ts)
    expect(c2.ts - c1.ts).toBeLessThan(0.4 * (b.ts - a.ts))
    expect(c1.Usat).toBeGreaterThan(a.Usat)
    expect(c1.Usat).toBeCloseTo(1.5, 1)
  })

  it('贝克钳位导通时：多出来的驱动电流流进集电极（器件 i_C = 负载电流 + 分流，i_B < 驱动电流）；关断瞬间 U_CE、N⁻ 电荷连续', () => {
    const r = switching(2, 1, true)
    const k = r.frames.findIndex((f) => f.t >= r.tOff)
    const on = r.frames[k - 1]
    const after = r.frames[k]
    expect(on.ib).toBeLessThan(2)
    expect(on.Ic - on.iL).toBeCloseTo(2 - on.ib, 3)
    expect(on.ib).toBeCloseTo(on.Irec, 2)
    expect(on.Uce - on.Ube).toBeCloseTo(0.7, 2)
    // 关断指令后：器件电流回到负载电流，存储电荷、U_CE 连续，N⁻ 不会突然被淹没
    expect(after.Ic).toBeCloseTo(after.iL, 6)
    expect(Math.abs(after.QC - on.QC) / on.QC).toBeLessThan(0.02)
    expect(Math.abs(after.QF - on.QF) / on.QF).toBeLessThan(0.05)
    expect(Math.abs(after.Uce - on.Uce)).toBeLessThan(0.05)
    expect(after.pW).toBeLessThan(1e14)
  })

  it('波形至少算到关断后 3 µs（画图的时间窗要用到）', () => {
    for (const bk of [false, true]) {
      const r = switching(1, 2, bk)
      expect(r.frames[r.frames.length - 1].t - r.tOff).toBeGreaterThan(3e-6)
    }
  })

  it('滑块范围内（I_B1 0.4–2 A、I_B2 0–2 A）四个开关时间都算得出来', () => {
    for (const b1 of [0.4, 1, 2]) for (const b2 of [0, 0.25, 1, 2]) for (const bk of [false, true]) {
      const r = switching(b1, b2, bk)
      for (const v of [r.td, r.tr, r.ts, r.tf]) expect(Number.isFinite(v) && v > 0).toBe(true)
    }
  })
})

describe('安全工作区与二次击穿（2.5）', () => {
  it('正偏：直流边界取 8 A、80 W、图 6 直流线中最小的，分段正确，任何一点都不超过 80 W', () => {
    expect(P_THERMAL).toBe(80)
    expect(DC_EDGES.wire).toBeCloseTo(10, 0)
    expect(DC_EDGES.thermal).toBeGreaterThan(35)
    expect(DC_EDGES.thermal).toBeLessThan(40)
    expect(soaLimit(8)).toBe('wire')
    expect(soaLimit(20)).toBe('thermal')
    expect(soaLimit(200)).toBe('sb')
    expect(soaLimit(420)).toBe('uceo')
    for (let U = 5; U < 400; U *= 1.05) {
      expect(dcLimit(U)).toBeLessThanOrEqual(IC_MAX)
      expect(U * dcLimit(U)).toBeLessThanOrEqual(P_THERMAL + 1e-9)
    }
    // 20 V、5 A（100 W）不安全
    expect(5).toBeGreaterThan(dcLimit(20))
    expect(300 * dcLimit(300)).toBeLessThan(12)
    for (let k = 1; k < FIG6_DC.length; k++) expect(FIG6_DC[k][0]).toBeGreaterThan(FIG6_DC[k - 1][0])
  })

  it('反偏：基极反偏越深边界越大；感性负载 5 A、400 V：0 V 不安全，−2 V、−5 V 安全；电阻负载都安全', () => {
    for (const U of [350, 400, 450]) {
      expect(rbsoaCurrent(5, U)).toBeGreaterThan(rbsoaCurrent(2, U))
      expect(rbsoaCurrent(2, U)).toBeGreaterThan(rbsoaCurrent(0, U))
    }
    expect(rbsoaCurrent(0, 550)).toBe(0)
    const ind = trajectory('ind', 5, 400)
    expect(insideRbsoa(ind, 5)).toBe(true)
    expect(insideRbsoa(ind, 0)).toBe(false)
    expect(insideRbsoa(ind, 2)).toBe(true)
    expect(insideRbsoa(trajectory('snub', 5, 400), 0)).toBe(true)
    // 关断段与截止阻断分开检查：0 V、RC 缓冲、600 V 钳位时关断段安全、阻断 600 V < 700 V 也通过
    expect(rbsoaCheck(trajectory('snub', 5, 600), 0)).toEqual({ turnOff: true, block: true })
    expect(rbsoaCheck(trajectory('ind', 5, 600), 0).turnOff).toBe(false)
    for (const v of [0, 2, 5] as const) expect(insideRbsoa(trajectory('res', 5, 400), v)).toBe(true)
    expect(RBSOA[5][RBSOA[5].length - 2][0]).toBe(700)
  })

  it('二次击穿示意模型：电流分配方程解得准；没有镇流电阻时电流集中到一条；有镇流电阻时低压稳定、高压失控', () => {
    const T = sbInit().T
    for (const U of [20, 100, 400]) for (const b of [false, true]) {
      const r = sbResidual(T, U, b)
      expect(r.spread).toBeLessThan(1e-9)
      expect(r.sum).toBeCloseTo(1, 9)
    }
    const run = (U: number, ballast: boolean) => {
      const s = sbInit()
      for (let t = 0; t < 30 && !s.failed; t += 0.05) sbStep(s, U, ballast, 0.05)
      const mid = (SB.N - 1) / 2
      return { share: s.I[mid] / s.I.reduce((a, b) => a + b, 0), failed: s.failed }
    }
    expect(run(20, false).failed).toBe(true)
    expect(run(400, false).failed).toBe(true)
    for (const U of [20, 50, 60]) {
      const low = run(U, true)
      expect(low.share).toBeLessThan(0.12)
      expect(low.failed).toBe(false)
    }
    for (const U of [80, 150, 400]) expect(run(U, true).failed).toBe(true)
  })

  it('二次击穿示意模型：回路增益 G = 1 的边界与仿真、与手册图 6 的二次击穿段一致', () => {
    // 边界上 G = 1
    for (const U of [70, 150, 400]) for (const b of [false, true]) {
      const I = sbLimit(U, b)
      expect(sbLoop(U, b, I * U).G).toBeCloseTo(1, 9)
    }
    // 40 W 时：有镇流电阻约 63 V 失稳（60 V 稳、80 V 失控见上），没有镇流电阻约 8.2 W 就失稳
    expect(sbLimit(60, true) * 60).toBeGreaterThan(SB.P)
    expect(sbLimit(70, true) * 70).toBeLessThan(SB.P)
    expect(sbLimit(100, false) * 100).toBeCloseTo(8.24, 1)
    expect(sbLimit(40, true)).toBe(Infinity)
    // 与图 6 直流线（60–400 V）相差不超过 25 %
    for (const [U, I] of FIG6_DC.filter(([u]) => u >= 60)) {
      const r = sbLimit(U, true) / I
      expect(r).toBeGreaterThan(0.75)
      expect(r).toBeLessThan(1.25)
    }
  })
})

describe('达林顿（2.6）', () => {
  it('放大区：增益约为两管之积，基极电流小一个数量级以上', () => {
    for (const I of [2, 5, 8]) {
      const d = darlington(I)
      const s = single(I)
      expect(d.gain).toBeGreaterThan(0.9 * d.beta1 * d.beta2)
      expect(d.Ib).toBeLessThan(s.Ib / 8)
      expect(d.Ic1 + d.Ic2).toBeCloseTo(I, 6)
    }
  })

  it('饱和导通：U_CE = U_CE1 + U_BE2，不低于 U_BE2，比单管高', () => {
    for (const I of [1, 5, 8]) {
      const d = darlingtonSat(I)!
      expect(d).not.toBeNull()
      expect(d.Usat).toBeCloseTo(d.Uce1 + d.Ube2, 2)
      expect(d.Usat).toBeGreaterThan(d.Ube2)
      expect(d.Usat).toBeGreaterThan(single(I).Usat)
    }
  })
})

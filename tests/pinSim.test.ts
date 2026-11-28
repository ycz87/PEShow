import { describe, it, expect } from 'vitest'
import { PinSim, PIN_SIM } from '../src/engine/physics/pinSim'
import { PIN, builtIn, forward, reverseField, wAtBV } from '../src/engine/physics/pin'
import type { Kind } from '../src/engine/physics/pnSim'

/** 推进 seconds 并返回各区个数的时间平均 */
function mean(sim: PinSim, seconds: number) {
  const m = { hP: 0, hN: 0, eN: 0, eK: 0 }
  let n = 0
  run(sim, seconds, () => {
    for (const k of ['hP', 'hN', 'eN', 'eK'] as const) m[k] += sim.census[k]
    n++
  })
  for (const k of ['hP', 'hN', 'eN', 'eK'] as const) m[k] /= n
  return m
}

/** 推进 seconds（舞台秒），每步 1/30 s */
function run(sim: PinSim, seconds: number, each?: () => void) {
  for (let k = 0; k < Math.round(seconds * 30); k++) {
    sim.step(1 / 30)
    each?.()
  }
}

describe('PiN 粒子仿真（第 0 章 PnSim 的子类）', { timeout: 30000 }, () => {
  it('零偏：三个区的多子个数保持，N⁻ 区几乎没有空穴，A、K 两端净电流 ≈ 0', () => {
    const sim = new PinSim()
    run(sim, 10)
    sim.resetCounters()
    // N⁻ 区只有 BASE = 12 个电子，平均时间要够长：30 s 平均时 60 次实测偏离 BASE −0.11 ± 0.60（约 1% 超出 1.5）。
    // 平衡值是施主数减去耗尽层裸露的 base − exposed ≈ 11.72；120 s 平均时 40 次实测偏离 BASE −0.24 ± 0.12，
    // 即偏离平衡值约 +0.04 ± 0.12
    const m = mean(sim, 120)
    expect(Math.abs(m.eK - PIN_SIM.HEAVY)).toBeLessThan(3)
    expect(Math.abs(m.hP - PIN_SIM.HEAVY)).toBeLessThan(3)
    expect(Math.abs(m.eN - (sim.base - sim.exposed))).toBeLessThan(0.5)
    expect(m.hN).toBeLessThan(0.1)
    expect(Math.abs(sim.counts.outA)).toBeLessThan(8)
  })

  it('正偏 30 A：N⁻ 区空穴的稳态分布与模型的悬链线一致', () => {
    const sim = new PinSim()
    sim.setBias({ mode: 'forward', urev: 0, current: 30 })
    sim.reset()
    run(sim, 20)
    const BINS = 8
    const acc = new Float64Array(BINS)
    const tmp = new Float64Array(BINS)
    let n = 0
    run(sim, 480, () => {
      sim.holeProfile(BINS, tmp)
      for (let k = 0; k < BINS; k++) acc[k] += tmp[k]
      n++
    })
    const st = forward(30 / PIN.A, { n: 801 })
    // 每列只有十几个粒子，相关时间很长，所以平均 480 s，看各列误差的平均与最大值。
    // 平均 120 s 时紧挨 N⁺ 的最后一列单次标准差 0.13（48 次中 1 次超 0.3、2 次各列平均超 0.1）；
    // 480 s 时 40 次实测各列标准差 ≤ 0.05、最大误差 0.10，各列平均 0.027 ± 0.007
    let sum = 0
    for (let k = 0; k < BINS; k++) {
      let m = 0
      let c = 0
      for (let i = 0; i < st.p.length; i++) {
        const xi = st.x[i] / PIN.W
        if (xi >= k / BINS && xi < (k + 1) / BINS) { m += st.p[i] / PIN.ND; c++ }
      }
      m /= c
      const err = Math.abs(acc[k] / n - m) / m
      sum += err / BINS
      expect(err).toBeLessThan(0.3)
    }
    expect(sum).toBeLessThan(0.1)
  }, 120000) // 约 10 s，机器忙时翻倍

  it('正偏：从零偏开始空穴越过压低的结注入 N⁻；电中性（N⁻ 电子 ≈ 施主 + 空穴），A 端流出与 K 端流入相等', () => {
    const sim = new PinSim()
    const bj0 = sim.bj
    sim.setBias({ mode: 'forward', urev: 0, current: 30 })
    run(sim, 20)
    expect(sim.bj).toBeLessThan(bj0 - 3)
    expect(sim.census.hN).toBeGreaterThan(60)
    sim.resetCounters()
    const m = mean(sim, 30)
    expect(Math.abs(m.eN - m.hN - PIN_SIM.BASE)).toBeLessThan(4)
    const { outA, inK } = sim.counts
    expect(outA).toBeGreaterThan(100)
    expect(Math.abs(outA - inK)).toBeLessThan(0.08 * outA)
  })

  it('电流越大，N⁻ 区里的粒子越多（weight 不随电流变）；拖动电流后 2 s 内就跟上', () => {
    const sim = new PinSim()
    sim.setBias({ mode: 'forward', urev: 0, current: 10 })
    run(sim, 9)
    const w = sim.weight
    // 10 A 时的个数取最后 1 s 的平均（单帧快照涨落约 8%）
    const n10 = mean(sim, 1).hN
    sim.setBias({ mode: 'forward', urev: 0, current: 90 })
    expect(sim.weight).toBe(w)
    run(sim, 2)
    const n90 = sim.census.hN
    // 300 次实测 n90 / n10 = 8.7 ± 0.6（最小 6.9）
    expect(n90).toBeGreaterThan(n10 * 6)
    sim.setBias({ mode: 'forward', urev: 0, current: 10 })
    run(sim, 2)
    // 跟上 = 拖回 10 A 后 2 s，90 A 多出来的空穴剩下不到 ±10%（也不能掉过头）。
    // 300 次实测剩下 1.0% ± 1.4%（−2.9%…7.1%，尾巴比正态重）。原来用 "< 1.5 倍 10 A 快照" 判断，约 600 次失败 1 次
    const left = (sim.census.hN - n10) / (n90 - n10)
    expect(left).toBeLessThan(0.1)
    expect(left).toBeGreaterThan(-0.1)
  })

  it('等离子体与 P⁺ 的浓度比：舞台上画的比真实的大几十倍，只在正偏时有值', () => {
    const sim = new PinSim()
    expect(sim.plasmaRatio).toBeNull()
    sim.setBias({ mode: 'forward', urev: 0, current: 30 })
    const r = sim.plasmaRatio!
    expect(r.real).toBeGreaterThan(0.004)
    expect(r.real).toBeLessThan(0.006)
    expect(r.stage / r.real).toBeGreaterThan(20)
    expect(r.stage / r.real).toBeLessThan(100)
  })

  it('反偏 600 V：耗尽层里的电子被扫走，裸露的施主由 P⁺ 一侧同样多的受主平衡；漏电流使 A、K 两端都有少量反向电流', () => {
    const sim = new PinSim()
    sim.setBias({ mode: 'reverse', urev: 600, current: 30 })
    run(sim, 15)
    const w = reverseField(600 + builtIn()).w / PIN.W
    const [, dr] = sim.depletion
    expect(dr).toBeCloseTo(PIN_SIM.XA + w * (PIN_SIM.XK - PIN_SIM.XA), 6)
    let inside = 0
    const E = sim.electrons
    for (let i = 0; i < E.cap; i++) if (E.alive[i] && E.x[i] > PIN_SIM.XA && E.x[i] < dr - 0.05) inside++
    expect(inside).toBeLessThanOrEqual(3)
    expect(Math.abs(sim.census.hP - (PIN_SIM.HEAVY - PIN_SIM.BASE * w))).toBeLessThan(5)
    sim.resetCounters()
    run(sim, 40)
    expect(sim.counts.outA).toBeLessThan(0)
    expect(sim.counts.inK).toBeLessThan(0)
  })

  it('从正偏切到反偏：存储的载流子被扫出（反向电流），之后 N⁻ 区只剩耗尽层外的少量电子', () => {
    const sim = new PinSim()
    sim.setBias({ mode: 'forward', urev: 0, current: 30 })
    sim.reset()
    run(sim, 5)
    expect(sim.census.hN).toBeGreaterThan(60)
    sim.setBias({ mode: 'reverse', urev: 600, current: 30 })
    sim.resetCounters()
    run(sim, 20)
    expect(sim.counts.outA).toBeLessThan(-100)
    expect(sim.census.hN).toBeLessThan(5)
    expect(sim.census.eN).toBeLessThan(PIN_SIM.BASE + 4)
  })

  it('只算欧姆电阻（假想）：没有空穴注入，N⁻ 区电子流向阳极，在 P⁺ 里复合或从阳极流出', () => {
    const sim = new PinSim()
    sim.setBias({ mode: 'ohmic', urev: 0, current: 30 })
    run(sim, 10)
    sim.resetCounters()
    expect(mean(sim, 30).hN).toBeLessThan(0.1)
    expect(sim.counts.outA).toBeGreaterThan(5)
    expect(sim.counts.inK).toBeGreaterThan(5)
  })
})

describe('1.1-2 普通 PN 结的两难：浓而短（10¹⁵、20 µm）与淡而长（1.3×10¹⁴、120 µm）', { timeout: 30000 }, () => {
  const DENSE = { ND: 1e15, W: wAtBV(1e15) }
  const LIGHT = { ND: PIN.ND, W: PIN.W }
  const plain = (geo: { ND: number; W: number }) => new PinSim(geo, PIN_SIM.HEAVY, true)
  /** 舞台上的长度（以示例 PiN 舞台全长为 1）：仿真坐标 × span */
  const stageLen = (s: PinSim, x: number) => x * s.span

  it('同一把尺：N 区长度与电子个数都按真实比例（浓度 ×7.7，长度 ÷6），N 区一直到阴极', () => {
    const d = plain(DENSE)
    const l = plain(LIGHT)
    expect(d.xk).toBeCloseTo(1, 9)
    expect(l.xk).toBeCloseTo(1, 9)
    expect(stageLen(d, d.wn) / stageLen(l, l.wn)).toBeCloseTo(DENSE.W / PIN.W, 6)
    expect(stageLen(d, d.xa)).toBeCloseTo(PIN_SIM.XA, 9)
    expect(d.base / l.base).toBeCloseTo((1e15 * DENSE.W) / (1.3e14 * PIN.W), 6)
    expect(d.bv).toBeGreaterThan(290)
    expect(d.bv).toBeLessThan(310)
  })

  it('零偏：N 区的电子个数保持在施主个数（阴极直接补电子），没有 N⁺', () => {
    const d = plain(DENSE)
    run(d, 10)
    const m = mean(d, 20)
    expect(m.eK).toBe(0)
    expect(Math.abs(m.eN - d.base)).toBeLessThan(2)
  })

  it('击穿时两者裸露的施主差不多（∝ E_C，只差约 1.3 倍），淡的展得长得多', () => {
    const d = plain(DENSE)
    const l = plain(LIGHT)
    d.setBias({ mode: 'reverse', urev: d.bv * 0.999, current: 0 })
    l.setBias({ mode: 'reverse', urev: l.bv * 0.999, current: 0 })
    const r = d.exposed / l.exposed
    expect(r).toBeGreaterThan(1.1)
    expect(r).toBeLessThan(1.5)
    const len = (s: PinSim) => stageLen(s, s.depletion[1] - s.xa)
    expect(len(l) / len(d)).toBeGreaterThan(4)
  })

  it('超过击穿电压：雪崩，大量电子–空穴对被扫向两端', () => {
    const d = plain(DENSE)
    d.setBias({ mode: 'reverse', urev: 400, current: 0 })
    expect(d.broken).toBe(true)
    run(d, 5)
    d.resetCounters()
    run(d, 10)
    expect(d.counts.outA).toBeLessThan(-100)
    expect(d.counts.inK).toBeLessThan(-100)
  })

  it('N 区直接接阴极：走到阴极的空穴被欧姆接触吸收（示例 PiN 的空穴则被 N⁻N⁺ 界面挡回）', () => {
    /** 在阴极（或 N⁻N⁺ 界面）左边放空穴，按 uid 只跟踪放进去的这些（背景热产生的不算） */
    class Holes extends PinSim {
      mine = new Set<number>()
      absorbed = new Set<number>()
      /** 放进去的空穴在 K 端被吸收的个数；其中不合规矩的次数：方向不对（out）、counts.inK 不是 +1、
       *  空穴还活着（没被吸收）、同一个空穴被记了两次 */
      atK = 0
      bad = 0
      inject(n: number, x: number) {
        for (let i = 0; i < n; i++) this.mine.add(this.holes.uid[this.spawnAt(1, x)])
      }
      protected contact(side: 'A' | 'K', who: Kind, out: boolean, y: number, uid: number) {
        const k0 = this.counts.inK
        super.contact(side, who, out, y, uid)
        if (side !== 'K' || who !== 1 || !this.mine.has(uid)) return
        this.atK++
        // 空穴到达 K：导线送进一个电子把它填掉，K 端流入 +1
        if (out || this.counts.inK - k0 !== 1 || this.holes.find(uid) !== -1 || this.absorbed.has(uid)) this.bad++
        this.absorbed.add(uid)
      }
      /** 放进去的空穴里还活着、位于 xk 右边的个数 */
      past() {
        let n = 0
        for (let i = 0; i < this.holes.cap; i++) if (this.holes.alive[i] && this.mine.has(this.holes.uid[i]) && this.holes.x[i] > this.xk) n++
        return n
      }
    }
    const N = 40
    const d = new Holes(DENSE, PIN_SIM.HEAVY, true)
    run(d, 3)
    d.inject(N, d.xk - 0.02)
    run(d, 2)
    // 30 次实测 2 s 内到达阴极 26.5 ± 3.2 个（最少 19；其余复合或向左扩散）；空穴在阴极反射时恒为 0
    expect(d.atK).toBeGreaterThanOrEqual(10)
    expect(d.bad).toBe(0)
    const p = new Holes(LIGHT, PIN_SIM.HEAVY, false)
    run(p, 3)
    p.inject(N, p.xk - 0.02)
    let past = 0
    run(p, 2, () => (past += p.past()))
    expect(p.atK).toBe(0)
    expect(past).toBe(0)
  })

  it('同样的电流：浓的电子多、跑得慢，淡的电子少、跑得快，两端计数一样快', () => {
    const d = plain(DENSE)
    const l = plain(LIGHT)
    for (const s of [d, l]) {
      s.setBias({ mode: 'ohmic', urev: 0, current: 30 })
      run(s, 10)
      s.resetCounters()
      run(s, 60)
    }
    const r = d.counts.inK / l.counts.inK
    expect(r).toBeGreaterThan(0.75)
    expect(r).toBeLessThan(1.33)
  })
})

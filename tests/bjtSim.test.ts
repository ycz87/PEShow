import { describe, expect, it } from 'vitest'
import { BJT_SIM, BjtSim } from '../src/engine/physics/bjtSim'

/** 推进 seconds（舞台秒），每步 1/30 s；事件没人取走，清掉 */
function run(sim: BjtSim, seconds: number) {
  for (let k = 0; k < Math.round(seconds * 30); k++) {
    sim.step(1 / 30)
    sim.events.length = 0
  }
}

/** 预热 warm 秒后计数 secs 秒，返回三个电极的速率（个/秒） */
function rates(sim: BjtSim, warm: number, secs: number) {
  run(sim, warm)
  sim.resetCounters()
  run(sim, secs)
  const f = sim.flow
  return { e: f.e / secs, b: f.b / secs, c: f.c / secs }
}

describe('NPN 粒子仿真（2.1，第 0 章 PnSim 的子类）', { timeout: 60000 }, () => {
  it('电荷守恒：发射极流入 = 基极送进 + 集电极流出（I_E = I_B + I_C，粒子计数）', () => {
    const r = rates(new BjtSim(), 15, 60)
    // 基区、集电区里的个数有涨落，两边相差不超过几个粒子
    expect(Math.abs(r.e - r.b - r.c) * 60).toBeLessThan(12)
  })

  it('厚基区：集电极几乎收不到电子；薄基区：集电极流出明显多于基极送进', () => {
    const thick = rates(new BjtSim(BJT_SIM.HEAVY, BJT_SIM.WB_THICK), 15, 60)
    expect(thick.c).toBeLessThan(0.25 * thick.b)
    const thin = rates(new BjtSim(BJT_SIM.HEAVY, BJT_SIM.WB_THIN), 15, 90)
    expect(thin.c).toBeGreaterThan(2 * thin.b)
  })

  it('基极电流驱动：给定的基极电流就是测得的基极电流，集电极电流随之增大', () => {
    const lo = new BjtSim()
    lo.setDrive('current', 0.5)
    const hi = new BjtSim()
    hi.setDrive('current', 1.5)
    const a = rates(lo, 15, 90)
    const b = rates(hi, 15, 90)
    expect(a.b).toBeGreaterThan(0.25)
    expect(a.b).toBeLessThan(0.9)
    expect(b.b).toBeGreaterThan(1)
    expect(b.b).toBeLessThan(2.2)
    expect(b.c).toBeGreaterThan(2 * a.c)
  })
})

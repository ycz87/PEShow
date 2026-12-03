// 2.1 NPN 晶体管的粒子舞台：共用的粒子舞台（useParticleStage）跑 BjtSim（发射区 / 基区 / 集电区），
// 外电路换成共发射极的两个回路（bjtCircuit.ts），器件下方留出基极回路的位置；
// 另外负责驱动方式的同步，读出三个电极的计数
import { ref, watch, type Ref } from 'vue'
import { DENSITY } from './settings'
import { useParticleStage } from './useParticleStage'
import { BJT_SIM, BjtSim, type BjtDrive } from '../engine/physics/bjtSim'
import { BjtCircuit } from '../engine/render/bjtCircuit'

/** 粒子数滑块 → 发射区的电子个数：默认 360，其余各区按比例（0.25–2 倍，同 PiN 舞台） */
export const bjtCount = (density: number) => Math.round(BJT_SIM.HEAVY * Math.min(2, Math.max(0.25, density / DENSITY.def)))

/** 器件下方留给基极回路的高度（像素） */
export const BJT_PAD_B = 64

export interface BjtStageOpts {
  host: Ref<HTMLDivElement | undefined>
  /** 基区宽度（舞台）；建好后不变 */
  wb: number
  /** 驱动方式与基极电流（个/秒，舞台） */
  drive: () => { mode: BjtDrive; ib: number }
  playing: Ref<boolean>
  speed: Ref<number>
  debugKey?: string
}

export function useBjtStage(o: BjtStageOpts) {
  /** 发射极流入的电子、基极送进的空穴、集电极流出的电子（净值，自上次清零） */
  const flow = ref({ e: 0, b: 0, c: 0 })
  /** 计数开始以来的仿真时间（可视秒） */
  const since = ref(0)
  const xb = ref(BJT_SIM.XE + o.wb)

  const st = useParticleStage<BjtSim>({
    host: o.host,
    playing: o.playing,
    speed: o.speed,
    debugKey: o.debugKey,
    make: (n) => new BjtSim(n, o.wb),
    count: bjtCount,
    circuit: (ctx) => new BjtCircuit(ctx),
    padB: BJT_PAD_B,
    setup(_pr, s) {
      const d = o.drive()
      s.setDrive(d.mode, d.ib)
      xb.value = s.xb
    },
    sync(s) {
      const d = o.drive()
      s.setDrive(d.mode, d.ib)
    },
    onPoll(s) {
      flow.value = s.flow
      since.value = s.t - s.countT0
    },
  })

  /** 计数器清零（换驱动、换基极电流后从新工况重新数） */
  function restartCount() {
    const s = st.sim()
    if (!s) return
    s.resetCounters()
    flow.value = s.flow
    since.value = 0
  }

  watch(o.drive, (d, old) => {
    const s = st.sim()
    if (!s) return
    s.setDrive(d.mode, d.ib)
    if (!old || d.mode !== old.mode || d.ib !== old.ib) restartCount()
  })

  return { ...st, flow, since, xb, restartCount }
}

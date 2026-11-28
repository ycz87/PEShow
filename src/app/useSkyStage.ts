// 1.6 肖特基二极管的粒子舞台：共用的粒子舞台（useParticleStage）跑 SkySim（金属 / N⁻ / N⁺），
// 另外负责偏置同步，读出结的形成进度与金属翻进 N⁻ 的电子个数（漏电流）
import { ref, watch, type Ref } from 'vue'
import { DENSITY } from './settings'
import { useParticleStage } from './useParticleStage'
import { SKY_GEO, SKY_SIM, SkySim, type SkyGeo, type SkySimBias } from '../engine/physics/skySim'

/** 粒子数滑块 → 金属的电子个数：默认 360，其余各区按比例（0.25–2 倍，同 PiN 舞台） */
const skyCount = (density: number) => Math.round(SKY_SIM.HEAVY * Math.min(2, Math.max(0.25, density / DENSITY.def)))

export interface SkyStageOpts {
  host: Ref<HTMLDivElement | undefined>
  bias: () => SkySimBias
  playing: Ref<boolean>
  speed: Ref<number>
  debugKey?: string
  /** 器件与几何（默认 1.6 的示例硅肖特基）；N⁻ 画短了的，器件按同一把尺画短 */
  geo?: SkyGeo
}

export function useSkyStage(o: SkyStageOpts) {
  /** 结的形成进度 0→1、是否仍在接触过程中（进度到 1 后耗尽层还要跟上一小会儿）、金属翻进 N⁻ 的电子累计个数 */
  const formation = ref(1)
  const forming = ref(false)
  const emitted = ref(0)
  /** 金属–N⁻、N⁻N⁺ 界面的位置（仿真坐标，建好后不变） */
  const xm = ref(SKY_SIM.XM)
  const xk = ref(SKY_SIM.XK)

  const st = useParticleStage<SkySim>({
    host: o.host,
    playing: o.playing,
    speed: o.speed,
    debugKey: o.debugKey,
    make: (n) => new SkySim(n, o.geo ?? SKY_GEO),
    count: skyCount,
    setup(pr, s) {
      s.setBias(o.bias())
      s.reset()
      pr.devSpan = s.span
      xm.value = s.xm
      xk.value = s.xk
    },
    sync: (s) => s.setBias(o.bias()),
    onPoll(s) {
      formation.value = s.formation
      forming.value = s.forming
      emitted.value = s.emitted
    },
  })

  watch(o.bias, (b, old) => {
    st.sim()?.setBias(b)
    // 偏置方式、反向电压或温度变了，计数器清零：净流向、漏电流的快慢都变了，从新工况重新数
    if (old && (b.mode !== old.mode || b.tC !== old.tC || b.urev !== old.urev)) st.sim()?.resetCounters()
  })

  /** 重新接触：粒子按"还没接触"重新布置，结在几秒内形成 */
  function contact() {
    const pr = st.r.value
    if (!pr) return
    for (const c of pr.bundle.cols) (c as SkySim).beginContact()
    st.replay()
  }

  /** 接触过程还没完就离开第 1 步：直接结束接触、按当前偏置重新布置，免得把锁住的外电路带进导通、截止 */
  function endContact() {
    const pr = st.r.value
    if (!pr || !(pr.sim as SkySim).forming) return
    for (const c of pr.bundle.cols) (c as SkySim).endContact()
    st.replay()
  }

  return { ...st, formation, forming, emitted, xm, xk, contact, endContact }
}

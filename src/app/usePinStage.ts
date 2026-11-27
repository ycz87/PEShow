// 第 1 章 PiN 的粒子舞台：共用的粒子舞台（useParticleStage）跑 PinSim（P⁺ / N / N⁺），
// 另外负责偏置同步，并读出 N 区粒子权重、等离子体浓度比与两端位置
import { ref, watch, type Ref } from 'vue'
import { DENSITY } from './settings'
import { useParticleStage } from './useParticleStage'
import { PIN_SIM, PinSim, type PinGeometry, type PinSimBias } from '../engine/physics/pinSim'

/**
 * 粒子数滑块（与第 0 章共用，默认 200）→ P⁺ 区的空穴个数：默认 360，其余各区按比例。
 * 缩放限制在 0.25–2 倍：再少 N⁻ 区就只剩一两个电子，再多两个对比舞台会卡
 */
const pinCount = (density: number) => Math.round(PIN_SIM.HEAVY * Math.min(2, Math.max(0.25, density / DENSITY.def)))

export interface PinStageOpts {
  host: Ref<HTMLDivElement | undefined>
  bias: () => PinSimBias
  playing: Ref<boolean>
  speed: Ref<number>
  geo?: PinGeometry
  /** 普通 PN 结（没有 N⁺）：器件按同一把尺画得短 */
  plain?: boolean
  tracing?: Ref<boolean>
  /** 调试时挂到 window.__pdvl 上的名字（默认 renderer） */
  debugKey?: string
  /** 每次轮询时调用（读额外的统计量） */
  onPoll?: (sim: PinSim) => void
  /** 点"重新开始"、粒子重新布置之后调用（清掉舞台组件自己的累计统计） */
  onReset?: () => void
}

export function usePinStage(o: PinStageOpts) {
  /** N 区粒子权重、正偏时阳极端等离子体与 P⁺ 的浓度比（舞台上的 / 真实的） */
  const weight = ref(1)
  const ratio = ref<{ stage: number; real: number } | null>(null)
  /** P⁺N 结与 N 区右端的位置（仿真坐标，建好后不变） */
  const xa = ref(PIN_SIM.XA)
  const xk = ref(PIN_SIM.XK)

  const st = useParticleStage<PinSim>({
    host: o.host,
    playing: o.playing,
    speed: o.speed,
    tracing: o.tracing,
    debugKey: o.debugKey,
    make: (n) => new PinSim(o.geo, n, o.plain),
    count: pinCount,
    setup(pr, s) {
      s.setBias(o.bias())
      s.reset()
      pr.devSpan = s.span
      xa.value = s.xa
      xk.value = s.xk
    },
    sync: (s) => s.setBias(o.bias()),
    onPoll(s) {
      weight.value = s.weight
      ratio.value = s.plasmaRatio
      o.onPoll?.(s)
    },
    onReset: o.onReset,
  })

  watch(o.bias, (b, old) => {
    st.sim()?.setBias(b)
    // 正偏、反偏切换时计数器清零：净流向反过来了
    if (old && b.mode !== old.mode) st.sim()?.resetCounters()
  })

  return { ...st, weight, ratio, xa, xk }
}

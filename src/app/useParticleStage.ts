// 第 1 章起的粒子舞台（各器件共用）：在一个 HTML 容器里建第 0 章的 PnRenderer，跑器件的 PnSim 子类，
// 负责创建与销毁、尺寸跟随、配色、粒子数滑块、播放控制，并定时把计数器等状态读给 Vue。
// 偏置怎样同步由各器件的封装（usePinStage、useSkyStage）自己处理
import { onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import { settings } from './settings'
import { dropDebug, exposeDebug } from './debug'
import { PnRenderer } from '../engine/render/PnRenderer'
import { PnBundle } from '../engine/physics/pnBundle'
import type { PnSim } from '../engine/physics/pnSim'
import type { Layers, StageLayout } from '../engine/render/layout'
import type { TraceInfo } from '../engine/render/tracer'
import type { StageCircuit } from '../engine/render/circuit'
import type { StageCtx } from '../engine/render/stage'

const NO_LAYERS: Layers = { field: false, potential: false, conc: false, band: false }
const POLL_MS = 120

export interface ParticleStageOpts<S extends PnSim> {
  host: Ref<HTMLDivElement | undefined>
  playing: Ref<boolean>
  speed: Ref<number>
  /** 建一个器件仿真（n 为粒子数滑块换算出的个数） */
  make: (n: number) => S
  /** 粒子数滑块 → 构造参数 n */
  count: (density: number) => number
  tracing?: Ref<boolean>
  /** 外电路的画法（默认二极管的两端回路；BJT 舞台是两个回路） */
  circuit?: (ctx: StageCtx) => StageCircuit
  /** 器件下方另留的高度（像素，BJT 舞台的基极回路） */
  padB?: number
  /** 调试时挂到 window.__pdvl 上的名字（默认 renderer） */
  debugKey?: string
  /** 仿真建好、渲染器初始化之前调用（设偏置、器件长度等） */
  setup?: (pr: PnRenderer, sim: S) => void
  /** 渲染器初始化完成后调用：把初始化期间（异步）变过的偏置补同步一次 */
  sync?: (sim: S) => void
  /** 每次轮询时调用（读额外的统计量） */
  onPoll?: (sim: S) => void
  /** 点"重新开始"、粒子重新布置之后调用（清掉舞台组件自己的累计统计） */
  onReset?: () => void
}

export function useParticleStage<S extends PnSim>(o: ParticleStageOpts<S>) {
  const r = shallowRef<PnRenderer>()
  const L = shallowRef<StageLayout>()
  const hostW = ref(0)
  /** 外电路计数、追踪信息、耗尽层两端 */
  const counts = ref({ outA: 0, inK: 0 })
  const trace = ref<TraceInfo | null>(null)
  /** A 端的净电流（粒子/秒，约 1 s 平滑；示意，真实电流以模型读数为准） */
  const current = ref(0)
  const depl = ref<[number, number]>([0, 0])
  const sim = () => r.value?.sim as S | undefined
  let ro: ResizeObserver | undefined
  let meter = 0

  function poll(pr: PnRenderer) {
    const s = pr.sim as S
    counts.value = { ...s.counts }
    trace.value = pr.trace ? { ...pr.trace } : null
    current.value = Math.abs(s.current) < 0.05 ? 0 : s.current
    depl.value = s.depletion
    o.onPoll?.(s)
  }

  onMounted(async () => {
    const host = o.host.value!
    hostW.value = host.clientWidth
    const pr = new PnRenderer(host, new PnBundle(o.count(settings.density), o.make, null), o.circuit)
    pr.padB = o.padB ?? 0
    o.setup?.(pr, pr.sim as S)
    depl.value = pr.sim.depletion
    pr.layers = { ...NO_LAYERS }
    // 电场箭头画在器件里；分布图另由舞台组件画在下方
    pr.fieldArrows = true
    await pr.init(settings.style, settings.theme)
    if (!o.host.value) {
      pr.destroy()
      return
    }
    hostW.value = host.clientWidth
    r.value = pr
    // 初始化要等一会儿，这期间 watch 因 r 还没就绪而跳过的改动在这里补上：粒子数、配色、偏置
    if (o.count(settings.density) !== pr.sim.target) pr.setCount(o.count(settings.density))
    pr.setStyle(settings.style, settings.theme)
    o.sync?.(pr.sim as S)
    pr.playing = o.playing.value
    pr.speed = o.speed.value
    pr.setTracing(!!o.tracing?.value)
    L.value = pr.L
    ro = new ResizeObserver(() => {
      hostW.value = host.clientWidth
      pr.resize(host.clientWidth, host.clientHeight)
      L.value = pr.L
    })
    ro.observe(host)
    poll(pr)
    meter = window.setInterval(() => poll(pr), POLL_MS)
    exposeDebug({ [o.debugKey ?? 'renderer']: pr })
  })

  onBeforeUnmount(() => {
    ro?.disconnect()
    clearInterval(meter)
    if (r.value) dropDebug(o.debugKey ?? 'renderer', r.value)
    r.value?.destroy()
  })

  watch(() => [settings.style, settings.theme] as const, ([s, t]) => r.value?.setStyle(s, t))
  watch(() => settings.density, (d) => {
    const pr = r.value
    if (!pr) return
    pr.setCount(o.count(d))
    poll(pr)
  })
  watch(o.playing, (p) => { if (r.value) r.value.playing = p })
  watch(o.speed, (s) => { if (r.value) r.value.speed = s })
  if (o.tracing) watch(o.tracing, (t) => r.value?.setTracing(t))

  /** 重新开始：粒子按当前偏置重新布置，计数器清零 */
  function replay() {
    const pr = r.value
    if (!pr) return
    pr.reset()
    o.onReset?.()
    poll(pr)
  }

  return { r, L, hostW, counts, trace, current, depl, sim, replay }
}

<script setup lang="ts">
// 1.6 肖特基二极管的粒子舞台（第 1–3 步）：第 0 章的粒子舞台跑 SkySim（见 useSkyStage），
// 画布上方是各区名称与外电路计数器，下方是与器件对齐的"电子要翻的坎"、播放控制与各步的滑块。
//  - contact：零偏，"重新接触"演示结的形成
//  - forward：正偏，电流滑块
//  - reverse：导通 / 关断切换（截止时有反向电压滑块）
//  - leak：反偏，反向电压与结温滑块（第 4 步代价 ①），数一数从金属翻回 N⁻ 的电子
// 默认插槽放在舞台下方，各步的补充内容（对照表、波形）由章节页面放进来；插槽参数 off 是第 3 步是否已关断。
// 舞台导通与否通过 conducting 事件告诉章节页面（点亮标题区的二极管符号）
import { computed, ref, watch } from 'vue'
import Bi from './Bi.vue'
import StageTransport from './StageTransport.vue'
import DensitySlider from './DensitySlider.vue'
import CurrentMeter from './CurrentMeter.vue'
import PinMarks from './PinMarks.vue'
import SkyBarrier from './SkyBarrier.vue'
import { fillBi } from '../app/settings'
import { useSlider } from '../app/useSlider'
import { useSkyStage } from '../app/useSkyStage'
import { SKY_SIM, type SkySimBias } from '../engine/physics/skySim'
import { SKY, builtInSky, depletionSky, forwardSky } from '../engine/physics/schottky'
import { forward, PIN } from '../engine/physics/pin'
import { stageHeight } from '../engine/render/layout'
import { UI as STAGE_UI } from '../devices/pn-junction/sections/ui'
import { UI } from '../devices/power-diode/sections/ui'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'
import { SKY_OFF, T_LEAK } from '../devices/power-diode/skyData'

const props = defineProps<{ view: 'contact' | 'forward' | 'reverse' | 'leak' }>()
const emit = defineEmits<{ conducting: [boolean] }>()
/** 反向电压（V）与结温（°C）：第 4 步的漏电流图与舞台共用。默认 60 V，与第 3 步下方的关断波形相同 */
const urev = defineModel<number>('urev', { default: SKY_OFF.UR })
const tC = defineModel<number>('tC', { default: 25 })

const host = ref<HTMLDivElement>()
const playing = ref(true)
const SPEEDS = [0.25, 0.5, 1, 2]
const speed = ref(1)

const current = ref(30)
/** 第 3 步：true = 已关断（反偏） */
const off = ref(false)

/** 反向电压拖到 0 时就是零偏（两个方向的热发射相抵，净电流为零），舞台回到平衡 */
const bias = computed<SkySimBias>(() => {
  const v = props.view
  const t = v === 'leak' ? tC.value : 25
  if (v === 'forward' || (v === 'reverse' && !off.value)) return { mode: 'forward', urev: 0, current: current.value, tC: 25 }
  if ((v === 'reverse' || v === 'leak') && urev.value >= 1) return { mode: 'reverse', urev: urev.value, current: 0, tC: t }
  return { mode: 'eq', urev: 0, current: 0, tC: t }
})
watch(() => bias.value.mode === 'forward', (on) => emit('conducting', on), { immediate: true })

const s = useSkyStage({ host, bias: () => bias.value, playing, speed })
const NO_LAYERS = { field: false, potential: false, conc: false, band: false }
const hostH = computed(() => (s.hostW.value ? stageHeight(s.hostW.value, NO_LAYERS) : 480))

const curSlider = useSlider(() => current.value, (v) => (current.value = v))
const urevSlider = useSlider(() => urev.value, (v) => (urev.value = v))
const tSlider = useSlider(() => tC.value, (v) => (tC.value = v))
/** 换步时回到导通；第 3 步与下方的关断波形用同一个工况（30 A、60 V）。接触过程没完就离开第 1 步，直接结束它 */
watch(
  () => props.view,
  (v, old) => {
    off.value = false
    if (old === 'contact') s.endContact()
    if (v === 'reverse') {
      current.value = SKY_OFF.IF
      urev.value = SKY_OFF.UR
    }
  },
)

/** 第 3 步的关断按钮：每次关断都是同一个实验（30 A → 60 V），与下面的波形一致；关断后可再拖动反压 */
function toggleOff() {
  if (!off.value) urev.value = SKY_OFF.UR
  off.value = !off.value
}

/**
 * 工况一变（拖滑块、关断、换步），暂停着的舞台就接着播放：读数、状态条是按新工况算的，
 * 粒子要动起来才会过渡到新工况，否则画面停在旧工况，与读数对不上
 */
watch(bias, () => (playing.value = true))
function contact() {
  playing.value = true
  s.contact()
}

defineExpose({ togglePlay: () => (playing.value = !playing.value) })

// ───────────── 读数（模型） ─────────────
const fwd = computed(() => forwardSky(current.value))
const pinU = computed(() => forward(current.value / PIN.A).U)
const pinText = computed(() => fillBi(U.ro.pin, { i: current.value.toFixed(0) }))
/** 接触的过程中坎、势垒区随进度长出来（与坎图一致）；结形成后是平衡值 */
/** U_bi 随接触进度长出来（与坎图一致）；φ_B 是金属与硅界面的固定参数，始终显示模型值 */
const ubi = computed(() => builtInSky() * s.formation.value)
const offText = computed(() => fillBi(U.off.stOff, { w: (depletionSky(urev.value) * 1e4).toFixed(1), W: (SKY.W * 1e4).toFixed(1) }))
/** 接触过程中（读数、坎图、状态文字都看它，与仿真一致） */
const forming = computed(() => s.forming.value)
const SCALED = { contact: UI.scaled.skyContact, forward: UI.scaled.skyForward, reverse: UI.scaled.skyReverse, leak: U.costs.leakScaled }
</script>

<template>
  <section class="stage panel">
    <div class="stage-top">
      <p v-if="view === 'contact'" class="ro">
        <span><Bi :t="U.ro.ubi" /> <b>{{ ubi.toFixed(2) }}</b> V</span>
        <span><Bi :t="U.ro.phi" /><small class="eqv"><Bi :t="U.ro.param" /></small> <b class="acc">{{ SKY.phiB.toFixed(2) }}</b> V</span>
        <span><Bi :t="U.ro.w" /> <b>{{ forming ? '…' : (depletionSky(0) * 1e4).toFixed(1) }}</b> µm</span>
        <small v-if="!forming" class="eqv"><Bi :t="U.ro.eq" /></small>
      </p>
      <p v-else-if="bias.mode === 'forward'" class="ro">
        <span><Bi :t="U.ro.j" /> <b>{{ fwd.J.toFixed(0) }}</b> A/cm²</span>
        <span><Bi :t="U.ro.uf" /> <b class="acc">{{ fwd.U.toFixed(2) }}</b> V</span>
        <span>≈ <Bi :t="U.ro.ub" /> <b>{{ fwd.Ub.toFixed(2) }}</b> V</span>
        <span>+ <Bi :t="U.ro.ud" /> <b>{{ fwd.Ud.toFixed(2) }}</b> V</span>
        <span><Bi :t="U.ro.holes" /> <b><Bi :t="U.ro.holesVal" /></b></span>
      </p>
      <p v-else class="ro">
        <span><Bi :t="U.ro.urev" /> <b class="fld">{{ urev.toFixed(0) }}</b> V</span>
        <span><Bi :t="U.ro.w" /> <b>{{ (depletionSky(urev) * 1e4).toFixed(1) }}</b> µm</span>
        <template v-if="view === 'leak'">
          <span><Bi :t="U.costs.temp" /> <b class="danger">{{ tC.toFixed(0) }}</b> °C</span>
          <span v-if="bias.mode === 'reverse'"><Bi :t="U.costs.emitted" /> <b class="acc">{{ s.emitted.value }}</b></span>
          <span v-else><Bi :t="U.costs.zeroBias" /></span>
        </template>
      </p>
    </div>

    <div ref="host" class="canvas-host" :style="{ height: `${hostH}px` }">
      <div v-if="s.L.value" class="overlay" aria-hidden="true">
        <PinMarks
          :L="s.L.value"
          :xa="SKY_SIM.XM"
          :xk="SKY_SIM.XK"
          :depl="s.depl.value"
          :counts="s.counts.value"
          :a-name="U.regions.metal"
          a-kind="m"
        />
      </div>
    </div>

    <SkyBarrier
      v-if="s.L.value"
      :mode="bias.mode"
      :urev="urev"
      :current="current"
      :formation="s.formation.value"
      :forming="forming"
      :dr="s.depl.value[1]"
      :x0="s.L.value.devX0"
      :w="s.L.value.devW"
      :width="s.L.value.width"
    />

    <p v-if="view === 'contact'" class="pst-state"><Bi :t="forming ? U.forming : U.formed" /></p>
    <p v-else-if="view === 'reverse'" class="pst-state"><Bi :t="!off ? U.off.stOn : bias.mode === 'eq' ? U.costs.zeroBias : offText" /></p>
    <p v-if="view === 'reverse'" class="cmp"><Bi :t="U.off.stageNote" /></p>
    <p v-if="bias.mode === 'reverse' && urev >= SKY.BV * 0.9" class="pst-state warn"><Bi :t="U.costs.nearBV" /></p>

    <ul class="legend">
      <li><i class="lg-dot e" /><Bi :t="STAGE_UI.legend.electron" /></li>
      <li><span class="beads" aria-hidden="true"><i class="lg-dot e small" /><i class="lg-dot e small" /><i class="lg-dot e small" /></span><Bi :t="STAGE_UI.legend.bead" /></li>
    </ul>

    <div class="stage-bottom">
      <StageTransport v-model:playing="playing" v-model:speed="speed" :speeds="SPEEDS" @replay="s.replay()">
        <button v-if="view === 'contact'" class="btn primary" @click="contact"><Bi :t="U.contact" /></button>
        <button v-if="view === 'reverse'" class="btn primary" @click="toggleOff"><Bi :t="off ? U.off.on : U.off.toggle" /></button>
        <template #end><DensitySlider :hint="UI.densityHint" /></template>
      </StageTransport>

      <label v-if="view === 'forward'" class="bias fwd">
        <span class="bias-name"><Bi :t="U.fwd.current" /></span>
        <input type="range" min="1" max="60" step="1" :value="curSlider.shown" @input="curSlider.input" @change="curSlider.release" />
        <output class="bias-val">{{ current.toFixed(0) }}<small> A</small></output>
      </label>
      <label v-if="(view === 'reverse' && off) || view === 'leak'" class="bias rev">
        <span class="bias-name"><Bi :t="U.ro.urev" /></span>
        <input type="range" min="0" :max="SKY.BV" step="10" :value="urevSlider.shown" @input="urevSlider.input" @change="urevSlider.release" />
        <output class="bias-val">{{ urev.toFixed(0) }}<small> V</small></output>
      </label>

      <label v-if="view === 'leak'" class="bias temp">
        <span class="bias-name"><Bi :t="U.costs.temp" /></span>
        <input type="range" :min="T_LEAK.min" :max="T_LEAK.max" step="5" :value="tSlider.shown" @input="tSlider.input" @change="tSlider.release" />
        <output class="bias-val">{{ tC.toFixed(0) }}<small> °C</small></output>
      </label>

      <CurrentMeter v-if="view === 'forward'" :value="s.current.value" :name="UI.flow" :hint="UI.flowHint" />
    </div>

    <p v-if="view === 'forward'" class="cmp">
      <Bi :t="pinText" /> <b>{{ pinU.toFixed(2) }}</b> V
    </p>
    <figure v-if="view === 'contact'" class="pn sp">
      <h3 class="panel-title"><Bi :t="U.pnCompare.title" /></h3>
      <table class="tt">
        <thead>
          <tr><th v-for="(h, k) in U.pnCompare.head" :key="k"><Bi :t="h" /></th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, k) in U.pnCompare.rows" :key="k">
            <td><Bi :t="r.k" /></td>
            <td><Bi :t="r.pn" /></td>
            <td class="sky"><Bi :t="r.sky" /></td>
          </tr>
        </tbody>
      </table>
    </figure>
    <slot :off="off" />
    <p class="scaled"><Bi :t="SCALED[view]" /></p>
  </section>
</template>

<style scoped>
.stage-top { min-height: 1.6em; }
.beads { display: inline-flex; gap: 2px; }
.cmp { margin: 0; font-size: 0.88rem; color: var(--ink-soft); }
.cmp b { font-family: var(--font-display); font-size: 1.1rem; color: var(--ink); }
.eqv { color: var(--ink-soft); }
.pn { margin: 0; }
.tt { border-collapse: collapse; font-size: 0.84rem; width: 100%; }
.tt th,
.tt td { padding: 4px 10px 4px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt td.sky { color: var(--accent); font-weight: 700; }
</style>

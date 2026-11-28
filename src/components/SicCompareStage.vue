<script setup lang="ts">
// 1.7 第 1、2 步：1200 V 理想设计的 Si 与 4H-SiC 肖特基上下并排，都是第 0 章的粒子舞台（SkySim，见 useSkyStage），
// 同一把尺（每微米像素相同），SiC 的漂移区只有 1/10 长，器件就画得短。换步时两个舞台连续运行。
//  - field：反偏，反向电压滑块；下方是与漂移区对齐的电场三角形（同一纵轴）
//  - drift：正偏 30 A，没有电导调制；压降、发热横条与"为什么差几百倍"的表
import { computed, ref, watch } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import StageTransport from './StageTransport.vue'
import DensitySlider from './DensitySlider.vue'
import PinMarks from './PinMarks.vue'
import PinBars, { type BarRow } from './PinBars.vue'
import SicFieldPlot from './SicFieldPlot.vue'
import { fillBi } from '../app/settings'
import { useSlider } from '../app/useSlider'
import { useSkyStage } from '../app/useSkyStage'
import { Q } from '../engine/physics/pn'
import { type SkyGeo, type SkySimBias } from '../engine/physics/skySim'
import { BV_CMP, CMP, EC, IDEAL, J_CMP } from '../engine/physics/sic'
import { sci } from '../engine/render/pin/common'
import { UI as STAGE_UI } from '../devices/pn-junction/sections/ui'
import { UI } from '../devices/power-diode/sections/ui'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'
import { UI_SKY } from '../devices/power-diode/sections/uiSky'

const props = defineProps<{ view: 'field' | 'drift' }>()
const C = U.cmp

/** 正偏的电流（A）：芯片 0.3 cm²，100 A/cm² */
const CURRENT = J_CMP * CMP.si.A
/** 硅的 N⁻ 画 12 个施主；SiC 按真实的电荷之比（N_D·W，约 8.3 倍） */
const BASE_SI = 12
const chargeRatio = (IDEAL.sic.ND * IDEAL.sic.W) / (IDEAL.si.ND * IDEAL.si.W)
const GEO = {
  si: { dev: CMP.si, drift: 1, base: BASE_SI, F0: 0.2, eRef: EC.sic, level: 1 / 10 },
  sic: { dev: CMP.sic, drift: IDEAL.sic.W / IDEAL.si.W, base: Math.round(BASE_SI * chargeRatio), F0: 0.2, eRef: EC.sic, level: 1 },
} satisfies Record<string, SkyGeo>

const playing = ref(true)
const SPEEDS = [0.25, 0.5, 1, 2]
const speed = ref(1)
const urev = ref(600)
const urevSlider = useSlider(() => urev.value, (v) => (urev.value = v))

const bias = (): SkySimBias =>
  props.view === 'drift'
    ? { mode: 'forward', urev: 0, current: CURRENT, tC: 25 }
    : urev.value >= 1
      ? { mode: 'reverse', urev: urev.value, current: 0, tC: 25 }
      : { mode: 'eq', urev: 0, current: 0, tC: 25 }

const hostSi = ref<HTMLDivElement>()
const hostSic = ref<HTMLDivElement>()
const si = useSkyStage({ host: hostSi, geo: GEO.si, bias, playing, speed, debugKey: 'si' })
const sic = useSkyStage({ host: hostSic, geo: GEO.sic, bias, playing, speed, debugKey: 'sic' })
const hostH = computed(() => {
  const w = si.hostW.value || sic.hostW.value
  return w ? Math.round(Math.min(260, Math.max(200, w * 0.28))) : 230
})
/** 工况一变，暂停着的舞台就接着播放（同 1.6） */
watch(() => [props.view, urev.value], () => (playing.value = true))

function replay() {
  si.replay()
  sic.replay()
}

defineExpose({ togglePlay: () => (playing.value = !playing.value) })

// ───────────── 读数（模型） ─────────────
const live = computed(() =>
  (['si', 'sic'] as const).map((k) => {
    const d = CMP[k]
    const f = d.forward(CURRENT)
    const w = d.depletion(urev.value)
    return {
      k,
      title: C[k],
      spec: fillBi(C.spec, { n: sci(d.ND, 1), w: (d.W * 1e4).toFixed(1) }),
      w: (w * 1e4).toFixed(w * 1e4 < 10 ? 2 : 1),
      full: w >= d.W * 0.999,
      E: (d.field(urev.value) / 1e6).toFixed(2),
      f,
      v: J_CMP / (Q * d.ND),
      stage: k === 'si' ? si : sic,
      host: k === 'si' ? hostSi : hostSic,
    }
  }),
)
const fmtV = (v: number) => (v < 10 ? v.toFixed(2) : v.toFixed(1))
const speedText = (v: number) => (v >= 1e5 ? `${(v / 1e5).toFixed(0)} km/s` : `${(v / 1e5).toFixed(2)} km/s`)

// ───────────── 第 2 步：压降与发热横条 ─────────────
const U_MAX = CMP.si.forward(CURRENT).U * 1.05
const rows = (val: (k: 'si' | 'sic') => number, max: number, text: (v: number) => string, color: string): BarRow[] =>
  (['si', 'sic'] as const).map((k) => ({ key: k, label: C[k], text: text(val(k)), f: Math.min(1, val(k) / max), color, strong: k === 'sic' }))
const dropRows = rows((k) => CMP[k].forward(CURRENT).U, U_MAX, (v) => `${fmtV(v)} V`, '--danger')
const heatRows = rows((k) => CMP[k].forward(CURRENT).U * CURRENT, U_MAX * CURRENT, (v) => `${v.toFixed(0)} W`, '--heat-out')

// ───────────── 对比表（1200 V 理想设计） ─────────────
const T = U.table
/** 比值 b/a 的写法：≥ 10 取整，< 1/10 写成 1/n（阈值留一点余量，免得 9.9999 这类舍入误差落到另一档） */
const ratio = (a: number, b: number) => {
  const r = b / a
  return r >= 9.95 ? `≈ ${r.toFixed(0)}` : r >= 1 ? `≈ ${r.toFixed(1)}` : 1 / r >= 9.95 ? `≈ 1/${(1 / r).toFixed(0)}` : `≈ ${r.toFixed(2)}`
}
const table = computed(() => {
  const s = IDEAL.si
  const c = IDEAL.sic
  const base = [
    { k: T.ec, si: `${(s.Ec / 1e6).toFixed(2)} MV/cm`, sic: `${(c.Ec / 1e6).toFixed(1)} MV/cm`, r: ratio(s.Ec, c.Ec) },
    { k: T.nd, si: `${sci(s.ND, 1)} cm⁻³`, sic: `${sci(c.ND, 1)} cm⁻³`, r: ratio(s.ND, c.ND) },
    { k: T.w, si: `${(s.W * 1e4).toFixed(0)} µm`, sic: `${(c.W * 1e4).toFixed(1)} µm`, r: ratio(s.W, c.W) },
  ]
  if (props.view === 'field') return base
  return [
    ...base,
    { k: T.mu, si: `${s.mu.toFixed(0)} cm²/(V·s)`, sic: `${c.mu.toFixed(0)} cm²/(V·s)`, r: ratio(s.mu, c.mu) },
    { k: T.ron, si: `${s.Ron.toFixed(2)} Ω·cm²`, sic: `${(c.Ron * 1e3).toFixed(2)} mΩ·cm²`, r: ratio(s.Ron, c.Ron) },
  ]
})
</script>

<template>
  <section class="stage panel">
    <p class="ro">
      <span><Bi :t="C.both" /></span>
      <span v-if="view === 'field'"><Bi :t="C.urev" /> <b class="fld">{{ urev.toFixed(0) }}</b> V</span>
      <span v-else><Bi :t="C.sameI" /> <b class="acc">{{ CURRENT.toFixed(0) }}</b> A（{{ J_CMP }} A/cm²），<Bi :t="C.noMod" /></span>
    </p>

    <div v-for="d in live" :key="d.k" class="dev">
      <div class="dev-head">
        <b class="dev-title"><Bi :t="d.title" /></b>
        <span><Bi :t="d.spec" /></span>
        <span v-if="view === 'field'" class="dev-live">
          <Bi :t="C.roW" /> <b>{{ d.w }}</b> µm<small v-if="d.full"> <Bi :t="C.full" /></small> · <Bi :t="C.roE" /> <b class="danger">{{ d.E }}</b> MV/cm
        </span>
        <span v-else class="dev-live">
          <Bi :t="C.roUd" /> <b class="danger">{{ fmtV(d.f.Ud) }}</b> V · <Bi :t="C.roUF" /> <b>{{ fmtV(d.f.U) }}</b> V · <Bi :t="C.roV" /> <b>{{ speedText(d.v) }}</b>
        </span>
      </div>
      <div :ref="(el) => (d.host.value = el as HTMLDivElement)" class="canvas-host" :style="{ height: `${hostH}px` }">
        <div v-if="d.stage.L.value" class="overlay" aria-hidden="true">
          <PinMarks
            :L="d.stage.L.value"
            :xa="d.stage.xm.value"
            :xk="d.stage.xk.value"
            :depl="d.stage.depl.value"
            :counts="d.stage.counts.value"
            :a-name="UI_SKY.regions.metal"
            a-kind="m"
          />
        </div>
      </div>
    </div>

    <figure v-if="view === 'field' && si.L.value" class="chart sp">
      <h3 class="panel-title"><Bi :t="U.field.title" /></h3>
      <SicFieldPlot :urev="urev" :x0="si.L.value.devX0 + si.xm.value * si.L.value.devW" :px-per-um="((si.xk.value - si.xm.value) * si.L.value.devW) / (CMP.si.W * 1e4)" :width="si.L.value.width" />
    </figure>

    <div class="pst-grid">
      <div class="pst-side">
        <template v-if="view === 'drift'">
          <PinBars :title="U.drift.bars" :rows="dropRows" />
          <PinBars :title="U.drift.heat" :rows="heatRows" />
        </template>
        <table class="tt">
          <thead>
            <tr><th v-for="(h, k) in T.head" :key="k"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, k) in table" :key="k">
              <td><Bi :t="r.k" /></td>
              <td>{{ r.si }}</td>
              <td class="sic">{{ r.sic }}</td>
              <td>{{ r.r }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pst-note"><Rich :t="view === 'field' ? U.field.note : U.drift.note" /></div>
    </div>

    <ul class="legend">
      <li><i class="lg-dot e" /><Bi :t="STAGE_UI.legend.electron" /></li>
    </ul>

    <div class="stage-bottom">
      <StageTransport v-model:playing="playing" v-model:speed="speed" :speeds="SPEEDS" @replay="replay">
        <template #end><DensitySlider :hint="UI.densityHint" /></template>
      </StageTransport>
      <label v-if="view === 'field'" class="bias rev">
        <span class="bias-name"><Bi :t="C.urev" /></span>
        <input type="range" min="0" :max="BV_CMP" step="10" :value="urevSlider.shown" @input="urevSlider.input" @change="urevSlider.release" />
        <output class="bias-val">{{ urev.toFixed(0) }}<small> V</small></output>
      </label>
    </div>

    <p class="scaled"><Bi :t="view === 'field' ? UI.scaled.sicField : UI.scaled.sicDrift" /></p>
  </section>
</template>

<style scoped>
.tt { border-collapse: collapse; font-size: 0.84rem; width: 100%; }
.tt th,
.tt td { padding: 4px 10px 4px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt td.sic { color: var(--accent); font-weight: 700; }
.chart { margin: 0; }
</style>

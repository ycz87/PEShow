<script setup lang="ts">
// 2.1 NPN 晶体管的粒子舞台（第 2–4 步）：第 0 章的粒子舞台跑 BjtSim（见 useBjtStage），共发射极的两个回路。
//  - thick：厚基区，发射结电压固定
//  - thin：薄基区，发射结电压固定（同 thick）
//  - gain：薄基区，基极电流滑块
// 厚、薄基区的几何不同，由章节页面按基区换一个组件实例（key）；thin 与 gain 共用一个实例，换步时连续运行
import { computed, ref, watch } from 'vue'
import Bi from './Bi.vue'
import StageTransport from './StageTransport.vue'
import DensitySlider from './DensitySlider.vue'
import BjtMarks from './BjtMarks.vue'
import { fillBi, settings } from '../app/settings'
import { useSlider } from '../app/useSlider'
import { BJT_PAD_B, bjtCount, useBjtStage } from '../app/useBjtStage'
import { BJT_SIM } from '../engine/physics/bjtSim'
import { stageHeight } from '../engine/render/layout'
import { UI as STAGE_UI } from '../devices/pn-junction/sections/ui'
import { UI_BJT as U } from '../devices/power-bjt/sections/ui'

const props = defineProps<{ view: 'thick' | 'thin' | 'gain' }>()

const host = ref<HTMLDivElement>()
const playing = ref(true)
const SPEEDS = [0.25, 0.5, 1, 2]
const speed = ref(1)

/** 基极电流（个/秒，默认粒子数下）：默认值就是薄基区电压驱动时的基极电流 */
const IB_DEF = BJT_SIM.IB0
const ib = ref(IB_DEF)
/** 滑块按默认粒子数标注，舞台按当前粒子数换算（各区个数都随粒子数缩放） */
const scale = computed(() => bjtCount(settings.density) / BJT_SIM.HEAVY)
const drive = computed(() => (props.view === 'gain' ? { mode: 'current' as const, ib: ib.value * scale.value } : { mode: 'voltage' as const, ib: 0 }))

const wb = props.view === 'thick' ? BJT_SIM.WB_THICK : BJT_SIM.WB_THIN
const s = useBjtStage({ host, wb, drive: () => drive.value, playing, speed })
const NO_LAYERS = { field: false, potential: false, conc: false, band: false }
const hostH = computed(() => (s.hostW.value ? stageHeight(s.hostW.value, NO_LAYERS, BJT_PAD_B) : 540))
const xd = computed(() => Math.min(0.96, s.xb.value + BJT_SIM.WD))

const ibSlider = useSlider(() => ib.value, (v) => (ib.value = v))
/** 进入"基极电流"一步时回到默认值，计数从头数 */
watch(() => props.view, (v) => {
  if (v === 'gain') ib.value = IB_DEF
  s.restartCount()
  playing.value = true
})

defineExpose({ togglePlay: () => (playing.value = !playing.value) })

const f = computed(() => s.flow.value)
const t = computed(() => Math.max(0.1, s.since.value))
/** 计数够多（基极至少 6 个）才给比值，免得开头的涨落误导 */
const ratio = computed(() => (f.value.b >= 6 ? Math.max(0, f.value.c) / f.value.b : null))
const sinceText = computed(() => fillBi(U.stage.since, { t: s.since.value.toFixed(0) }))
const ratesText = computed(() => fillBi(U.stage.rates, { b: (Math.max(0, f.value.b) / t.value).toFixed(2), c: (Math.max(0, f.value.c) / t.value).toFixed(2) }))
</script>

<template>
  <section class="stage panel">
    <div class="stage-top">
      <p class="ro">
        <span v-if="ratio !== null"><Bi :t="U.stage.ratio" /> <b class="acc">{{ ratio.toFixed(ratio < 1 ? 2 : 1) }}</b></span>
        <span v-else><Bi :t="U.stage.ratioWait" /></span>
        <span><Bi :t="ratesText" /></span>
        <small><Bi :t="sinceText" /></small>
      </p>
    </div>

    <div ref="host" class="canvas-host" :style="{ height: `${hostH}px` }">
      <div v-if="s.L.value" class="overlay" aria-hidden="true">
        <BjtMarks :L="s.L.value" :xb="s.xb.value" :xd="xd" :flow="f" />
      </div>
    </div>

    <p class="pst-state"><Bi :t="U.stage.state[view]" /></p>
    <p v-if="view === 'gain'" class="pst-state"><Bi :t="U.stage.where" /></p>

    <ul class="legend">
      <li><i class="lg-dot e" /><Bi :t="STAGE_UI.legend.electron" /></li>
      <li><i class="lg-dot h" /><Bi :t="STAGE_UI.legend.hole" /></li>
      <li><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="3.5" fill="none" stroke="var(--heat-out)" stroke-width="1.8" /><circle cx="9" cy="9" r="7.5" fill="none" stroke="var(--heat-out)" stroke-width="1.5" opacity="0.5" /></svg><Bi :t="U.legend.recomb" /></li>
      <li><span class="beads" aria-hidden="true"><i class="lg-dot e small" /><i class="lg-dot e small" /><i class="lg-dot e small" /></span><Bi :t="STAGE_UI.legend.bead" /></li>
    </ul>

    <div class="stage-bottom">
      <StageTransport v-model:playing="playing" v-model:speed="speed" :speeds="SPEEDS" @replay="s.replay(); s.restartCount()">
        <template #end><DensitySlider :hint="U.densityHint" /></template>
      </StageTransport>
      <label v-if="view === 'gain'" class="bias fwd" :title="U.stage.ibHint.zh">
        <span class="bias-name"><Bi :t="U.stage.ib" /></span>
        <input type="range" min="0.2" max="1.8" step="0.1" :value="ibSlider.shown" @input="ibSlider.input" @change="ibSlider.release" />
        <output class="bias-val">{{ ib.toFixed(1) }}<small> <Bi :t="U.stage.ibUnit" /></small></output>
      </label>
    </div>

    <p v-if="view === 'gain'" class="cmp"><Bi :t="U.stage.real" /></p>
    <p class="scaled"><Bi :t="U.stage.scaled" /></p>
  </section>
</template>

<style scoped>
.stage-top { min-height: 1.6em; }
.beads { display: inline-flex; gap: 2px; }
.cmp { margin: 0; font-size: 0.85rem; color: var(--ink-soft); }
</style>

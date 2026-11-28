<script setup lang="ts">
// 1.7-4：① 正向压降随温度（结温滑块，25 °C 虚线对照，交点，手册对照）② MPS 结构的剖面示意
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import SicFwdPlot from './SicFwdPlot.vue'
import SicMps from './SicMps.vue'
import { fillBi } from '../app/settings'
import { SIC, crossSic } from '../engine/physics/sic'
import { T_SIC } from '../devices/power-diode/sicData'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'
import { UI } from '../devices/power-diode/sections/ui'

const T = U.temp
const tC = ref(150)
const cold = SIC.forward(SIC.IF, 25)
const hot = computed(() => SIC.forward(SIC.IF, tC.value))
const cross = computed(() => (tC.value > 25 ? crossSic(tC.value) : null))
const roT = computed(() => fillBi(T.roT, { t: tC.value.toFixed(0) }))
/** 说明里的交点：取 150 °C（与默认结温相同） */
const note = fillBi(T.tcNote, { i: (crossSic(150) ?? 0).toFixed(0) })
const parts = (f: { Ub: number; Ud: number; Us: number }) => `${f.Ub.toFixed(2)} / ${(f.Ud + f.Us).toFixed(2)}`
</script>

<template>
  <section class="stage panel sic-temp">
    <h3 class="part"><Bi :t="T.partTc" /></h3>
    <div class="stage-bottom">
      <label class="bias temp">
        <span class="bias-name"><Bi :t="T.slider" /></span>
        <input v-model.number="tC" type="range" :min="T_SIC.min" :max="T_SIC.max" step="5" />
        <output class="bias-val">{{ tC }}<small> °C</small></output>
      </label>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="T.plotTitle" /></h3>
        <SicFwdPlot :t="tC" />
      </figure>
      <div class="pst-side">
        <dl class="pst-ro">
          <dt><Bi :t="T.ro25" /></dt>
          <dd><b>{{ cold.U.toFixed(2) }}</b> V</dd>
          <dt><Bi :t="roT" /></dt>
          <dd><b class="danger">{{ hot.U.toFixed(2) }}</b> V</dd>
          <dt><Bi :t="T.roParts" /></dt>
          <dd>{{ parts(cold) }} → {{ parts(hot) }} V</dd>
          <dt><Bi :t="T.roCross" /></dt>
          <dd><b class="acc">{{ cross === null ? '—' : cross.toFixed(1) }}</b> A</dd>
        </dl>
        <p class="hint"><Bi :t="T.below" /> · <Bi :t="T.above" /></p>
        <table class="tt">
          <thead>
            <tr><th v-for="(h, k) in T.dsHead" :key="k"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="r in T.ds" :key="r.name">
              <td>{{ r.name }}</td>
              <td>{{ r.c }}</td>
              <td><Bi :t="r.h" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="pst-note"><Rich :t="note" /></div>

    <h3 class="part"><Bi :t="T.partMps" /></h3>
    <SicMps />
    <p class="scaled"><Bi :t="UI.scaled.sicTemp" /></p>
  </section>
</template>

<style scoped>
.sic-temp { display: flex; flex-direction: column; gap: 10px; }
.part { margin: 4px 0 0; font-size: 1rem; color: var(--accent); }
.hint { margin: 0; font-size: 0.82rem; color: var(--ink-soft); }
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; }
.tt th,
.tt td { padding: 3px 6px 3px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); vertical-align: top; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.sp { margin: 0; }
</style>

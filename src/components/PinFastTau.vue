<script setup lang="ts">
// 1.5-1 寿命与折中：拖动寿命 τ（五档），看 30 A 导通时 N⁻ 区的载流子分布、U_F–Q_F 折中曲线上的工作点，
// 以及手册测法下的关断波形（虚线为示例 PiN）。数值都来自模型
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import PinRefNote from './PinRefNote.vue'
import PinPlasmaPlot from './PinPlasmaPlot.vue'
import PinTradeoffPlot from './PinTradeoffPlot.vue'
import PinWavePlot from './PinWavePlot.vue'
import { TAUS, TAU_REF, offAt, steady } from '../devices/power-diode/fastData'
import { UI_FAST as U } from '../devices/power-diode/sections/uiFast'
import { UI } from '../devices/power-diode/sections/ui'

const idx = ref(TAUS.indexOf(TAU_REF))
const tau = computed(() => TAUS[idx.value])
const st = computed(() => steady(tau.value))
const refSt = steady(TAU_REF)
/** 浓度图的纵轴取最长寿命时的最大值，五档同一比例 */
const pMax = Math.max(...steady(TAUS[TAUS.length - 1]).frame.p)
const off = computed(() => offAt(tau.value))
const offRef = offAt(TAU_REF)
const T_MAX = 0.7e-6
const us = (s: number) => (s * 1e6).toFixed(s < 1e-6 ? 1 : 0)
const ns = (s: number) => Math.round(s * 1e9)
/** 当前寿命的 t_a、t_b 标在波形上 */
const spans = computed(() => [
  { t1: off.value.r.t0, t2: off.value.r.t1, label: 't_a', row: 0 },
  { t1: off.value.r.t1, t2: off.value.r.t2, label: 't_b', row: 1 },
])
/** 五档一起列出：每档的关断都算出来（第一次进入约 0.6 s，之后缓存） */
const rows = TAUS.map((t) => {
  const s = steady(t)
  const r = offAt(t).r
  return { t, U: s.U.toFixed(2), QF: (s.QF * 1e6).toFixed(0), Qrr: (r.Qrr * 1e6).toFixed(1), ta: ns(r.ta), tb: ns(r.tb), S: r.S.toFixed(2) }
})
</script>

<template>
  <section class="stage panel">
    <PinRefNote :extra="false" />
    <label class="bias fwd">
      <span class="bias-name"><Bi :t="U.tau" /></span>
      <input v-model.number="idx" type="range" min="0" :max="TAUS.length - 1" step="1" />
      <output class="bias-val">{{ us(tau) }}<small> µs</small></output>
    </label>
    <div class="pst-grid even">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.plasma" /><span class="hint"><Bi :t="U.plasmaHint" /></span></h3>
        <PinPlasmaPlot :frame="st.frame" :x="st.x" :p-max="pMax" />
        <dl class="pst-ro">
          <dt>W/(2L_a)</dt>
          <dd><b>{{ st.ratio.toFixed(1) }}</b></dd>
          <dt>Q_F</dt>
          <dd><b class="acc">{{ (st.QF * 1e6).toFixed(1) }}</b> µC</dd>
          <dt>U_F</dt>
          <dd><b :class="st.U > 2.5 ? 'danger' : 'pot'">{{ st.U.toFixed(2) }}</b> V</dd>
        </dl>
      </figure>
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.trade" /></h3>
        <PinTradeoffPlot :op="st" :ref-pt="refSt" />
      </figure>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.off" /></h3>
        <PinWavePlot
          :series="[{ s: off.s }, ...(tau === TAU_REF ? [] : [{ s: offRef.s, cls: 'alt' }])]"
          :t="null"
          :t-max="T_MAX"
          :i-lim="[-160, 40]"
          :u-lim="[-1000, 100]"
          :i-ticks="[-150, -100, -50, 0]"
          :u-ticks="[-1000, -600, -200]"
          :shade="{ t1: off.r.t0, t2: off.r.t2 }"
          :spans="spans"
        />
      </figure>
      <div class="pst-side">
        <table class="tt">
          <thead>
            <tr><th v-for="(h, k) in U.rowHead" :key="k"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.t" :class="{ on: r.t === tau }">
              <td>{{ us(r.t) }} µs</td>
              <td>{{ r.U }} V</td>
              <td>{{ r.QF }} µC</td>
              <td>{{ r.Qrr }} µC</td>
              <td>{{ r.ta }} ns</td>
              <td>{{ r.tb }} ns</td>
              <td class="s">{{ r.S }}</td>
            </tr>
          </tbody>
        </table>
        <div class="pst-note"><Rich :t="U.tradeNote" /></div>
      </div>
    </div>
    <aside class="callout">
      <b class="co-title"><Bi :t="U.fastSoftTitle" /></b>
      <Rich :t="U.fastSoft" />
    </aside>
    <p class="scaled"><Bi :t="UI.scaled.fastTau" /></p>
  </section>
</template>

<style scoped>
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; font-variant-numeric: tabular-nums; }
.tt th,
.tt td { padding: 3px 6px 3px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); white-space: nowrap; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt tr.on td { background: color-mix(in srgb, var(--accent) 16%, transparent); font-weight: 700; }
.tt td.s { color: var(--danger); font-weight: 700; }
.callout {
  padding: 10px 14px;
  border-radius: 12px;
  border: 2px solid var(--danger);
  background: color-mix(in srgb, var(--danger) 8%, transparent);
  font-size: 0.9rem;
}
.co-title { display: block; font-family: var(--font-display); font-size: 1.05rem; color: var(--danger); margin-bottom: 4px; }
</style>

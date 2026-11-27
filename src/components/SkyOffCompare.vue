<script setup lang="ts">
// 1.6-3 的关断对比：手册测法（30 A、500 A/µs、60 V）下示例肖特基（实线）与示例 PiN（虚线）的波形叠在一张图上，
// 时间游标播放（舞台上点"关断"时从头播放）；右侧是读数与两只二极管的对照表
import { computed, watch } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import PinWavePlot from './PinWavePlot.vue'
import TimeScrub from './TimeScrub.vue'
import { fillBi } from '../app/settings'
import { useTimeCursor } from '../app/useTimeCursor'
import { SKY_OFF, T_SKY_OFF, skyOff } from '../devices/power-diode/skyData'
import { seriesAt } from '../devices/power-diode/dynWaves'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'

/** off：上面舞台是否已关断 */
const props = defineProps<{ off: boolean }>()
const d = skyOff()
const c = useTimeCursor(T_SKY_OFF, 8)
watch(() => props.off, (v) => v && c.replay())
/** 读数与图上的游标点用同一个插值 */
const now = computed(() => ({ sky: seriesAt(d.sky, 'i', c.t.value), pin: seriesAt(d.pin, 'i', c.t.value) }))
const hlines = [{ y: -SKY_OFF.UR, ch: 'u' as const, label: '−U_R' }]
const ns = (s: number) => Math.round(s * 1e9)
const note = fillBi(U.off.note, {
  u: SKY_OFF.UR,
  w0: (d.dep.w0 * 1e4).toFixed(1),
  w1: (d.dep.w1 * 1e4).toFixed(1),
  q: (d.dep.Q * 1e9).toFixed(0),
  urm: d.rs.URM.toFixed(0),
  qp: (d.dep.Qpeak * 1e9).toFixed(0),
  qc: (d.rs.Qc * 1e9).toFixed(0),
})
const rows = [
  { k: U.off.rows.irm, sky: `${d.rs.IRM.toFixed(1)} A`, pin: `${d.rp.IRM.toFixed(0)} A` },
  { k: U.off.rows.q, sky: `${(d.rs.Qc * 1e9).toFixed(0)} nC`, pin: `${(d.rp.Qrr * 1e6).toFixed(1)} µC` },
  { k: U.off.rows.qEnd, sky: U.off.rows.qSkyEnd, pin: U.off.rows.qPinEnd },
  { k: U.off.rows.qWhat, sky: U.off.rows.qSky, pin: U.off.rows.qPin },
  { k: U.off.rows.urm, sky: `${d.rs.URM.toFixed(0)} V`, pin: `${d.rp.URM.toFixed(0)} V` },
]
</script>

<template>
  <div class="off">
    <TimeScrub :c="c" />
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.off.wave" /></h3>
        <PinWavePlot
          :series="[{ s: d.sky }, { s: d.pin, cls: 'alt' }]"
          :t="c.t.value"
          :t-max="T_SKY_OFF"
          :i-lim="[-45, 35]"
          :u-lim="[-300, 50]"
          :i-ticks="[-40, -20, 0, 20]"
          :u-ticks="[-300, -200, -100, 0]"
          :hlines="hlines"
        />
        <ul class="keys">
          <li><i class="sw i" /><Bi :t="U.off.keySky" /></li>
          <li><i class="sw i alt" /><Bi :t="U.off.keyPin" /></li>
        </ul>
      </figure>
      <div class="pst-side">
        <dl class="pst-ro">
          <dt>t</dt>
          <dd><b>{{ ns(c.t.value) }}</b> ns</dd>
          <dt><Bi :t="U.off.keySky" /></dt>
          <dd><b class="acc">{{ now.sky.toFixed(1) }}</b> A</dd>
          <dt><Bi :t="U.off.keyPin" /></dt>
          <dd><b>{{ now.pin.toFixed(1) }}</b> A</dd>
        </dl>
        <table class="tt">
          <thead>
            <tr><th v-for="(h, k) in U.off.tHead" :key="k"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, k) in rows" :key="k">
              <td><Bi :t="r.k" /></td>
              <td class="sky"><Bi v-if="typeof r.sky !== 'string'" :t="r.sky" /><template v-else>{{ r.sky }}</template></td>
              <td><Bi v-if="typeof r.pin !== 'string'" :t="r.pin" /><template v-else>{{ r.pin }}</template></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="pst-note"><Rich :t="note" /></div>
    <div class="pst-note"><Rich :t="U.off.switchNote" /></div>
  </div>
</template>

<style scoped>
.off { display: flex; flex-direction: column; gap: 10px; }
.sw.i { border-color: var(--electron); }
.sw.i.alt { border-top-style: dashed; }
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; }
.tt th,
.tt td { padding: 3px 6px 3px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); vertical-align: top; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt td.sky { color: var(--accent); font-weight: 700; }
</style>

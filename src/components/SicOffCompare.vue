<script setup lang="ts">
// 1.7-3 关断对比：1.4 的手册测法（30 A、600 V、500 A/µs）下示例 SiC 肖特基（实线）与示例 PiN（虚线）叠在一张图上，
// 时间游标播放；结温滑块（25–125 °C）换温度时从头播放。右侧是读数、对照表与反向电荷随结温的表，下面是手册对照
import { computed, ref, watch } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import PinWavePlot from './PinWavePlot.vue'
import TimeScrub from './TimeScrub.vue'
import { fillBi } from '../app/settings'
import { useTimeCursor } from '../app/useTimeCursor'
import { SIC_OFF, SIC_TEMPS, T_SIC_OFF, sicOff, sicQc } from '../devices/power-diode/sicData'
import { seriesAt } from '../devices/power-diode/dynWaves'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'
import { UI } from '../devices/power-diode/sections/ui'

const k = ref(0)
const tC = computed(() => SIC_TEMPS[k.value])
const d = computed(() => sicOff(tC.value))
const c = useTimeCursor(T_SIC_OFF, 8)
watch(k, () => c.replay())

const now = computed(() => ({ sic: seriesAt(d.value.sic, 'i', c.t.value), pin: seriesAt(d.value.pin, 'i', c.t.value) }))
const hlines = [{ y: -SIC_OFF.UR, ch: 'u' as const, label: '−U_R' }]
const ns = (s: number) => Math.round(s * 1e9)
const uc = (q: number) => (q * 1e6).toFixed(2)

const rows = computed(() => {
  const { rs, rp } = d.value
  return [
    { k: U.off.rows.irm, sic: `${rs.IRM.toFixed(1)} A`, pin: `${rp.IRM.toFixed(0)} A` },
    { k: U.off.rows.q, sic: `${uc(rs.Qc)} µC`, pin: `${(rp.Qrr * 1e6).toFixed(1)} µC` },
    { k: U.off.rows.qWhat, sic: U.off.rows.qSic, pin: U.off.rows.qPin },
    { k: U.off.rows.urm, sic: `${rs.URM.toFixed(0)} V`, pin: `${rp.URM.toFixed(0)} V` },
  ]
})
/** 反向电荷随结温：五档都列出（进入这一步时算，约 0.2 s，之后缓存） */
const byTemp = SIC_TEMPS.map((t) => ({ t, sic: uc(sicOff(t).rs.Qc), pin: (sicOff(t).rp.Qrr * 1e6).toFixed(1) }))

const lo = sicOff(SIC_TEMPS[0])
const hi = sicOff(SIC_TEMPS[SIC_TEMPS.length - 1])
const note = fillBi(U.off.note, {
  q600: uc(sicQc(SIC_OFF.UR)),
  urm: lo.rs.URM.toFixed(0),
  qc: uc(lo.rs.Qc),
  dq: (((hi.rs.Qc - lo.rs.Qc) / lo.rs.Qc) * 100).toFixed(1),
  q25: (lo.rp.Qrr * 1e6).toFixed(1),
  q125: (hi.rp.Qrr * 1e6).toFixed(1),
})
const ds = [fillBi(U.off.ds[0], { q: uc(sicQc(800)) }), U.off.ds[1]]
const switchNote = computed(() => fillBi(U.off.switchNote, { ip: d.value.rp.IRM.toFixed(0), is: d.value.rs.IRM.toFixed(0) }))
</script>

<template>
  <section class="stage panel off">
    <div class="stage-bottom">
      <label class="bias temp">
        <span class="bias-name"><Bi :t="U.off.temp" /></span>
        <input v-model.number="k" type="range" min="0" :max="SIC_TEMPS.length - 1" step="1" />
        <output class="bias-val">{{ tC }}<small> °C</small></output>
      </label>
    </div>
    <TimeScrub :c="c" />
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.off.wave" /></h3>
        <PinWavePlot
          :series="[{ s: d.sic }, { s: d.pin, cls: 'alt' }]"
          :t="c.t.value"
          :t-max="T_SIC_OFF"
          :i-lim="[-70, 35]"
          :u-lim="[-1000, 100]"
          :i-ticks="[-60, -40, -20, 0, 20]"
          :u-ticks="[-900, -600, -300, 0]"
          :hlines="hlines"
        />
        <ul class="keys">
          <li><i class="sw i" /><Bi :t="U.off.keySic" /></li>
          <li><i class="sw i alt" /><Bi :t="U.off.keyPin" /></li>
        </ul>
      </figure>
      <div class="pst-side">
        <dl class="pst-ro">
          <dt>t</dt>
          <dd><b>{{ ns(c.t.value) }}</b> ns</dd>
          <dt><Bi :t="U.off.keySic" /></dt>
          <dd><b class="acc">{{ now.sic.toFixed(1) }}</b> A</dd>
          <dt><Bi :t="U.off.keyPin" /></dt>
          <dd><b>{{ now.pin.toFixed(1) }}</b> A</dd>
        </dl>
        <table class="tt">
          <thead>
            <tr><th v-for="(h, j) in U.off.tHead" :key="j"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, j) in rows" :key="j">
              <td><Bi :t="r.k" /></td>
              <td class="sic"><Bi v-if="typeof r.sic !== 'string'" :t="r.sic" /><template v-else>{{ r.sic }}</template></td>
              <td><Bi v-if="typeof r.pin !== 'string'" :t="r.pin" /><template v-else>{{ r.pin }}</template></td>
            </tr>
          </tbody>
        </table>
        <figure class="sp">
          <h3 class="panel-title"><Bi :t="U.off.tempTitle" /></h3>
          <table class="tt">
            <thead>
              <tr><th v-for="(h, j) in U.off.tempHead" :key="j"><Bi :t="h" /></th></tr>
            </thead>
            <tbody>
              <tr v-for="r in byTemp" :key="r.t" :class="{ cur: r.t === tC }">
                <td>{{ r.t }} °C</td>
                <td class="sic">{{ r.sic }} µC</td>
                <td>{{ r.pin }} µC</td>
              </tr>
            </tbody>
          </table>
        </figure>
      </div>
    </div>
    <div class="pst-note"><Rich :t="note" /></div>
    <div class="pst-note">
      <b><Bi :t="U.off.dsTitle" /></b>
      <ul class="ds">
        <li v-for="(t, j) in ds" :key="j"><Rich :t="t" /></li>
      </ul>
    </div>
    <div class="pst-note"><Rich :t="switchNote" /></div>
    <p class="scaled"><Bi :t="UI.scaled.sicOff" /></p>
  </section>
</template>

<style scoped>
.off { display: flex; flex-direction: column; gap: 10px; }
.sw.i { border-color: var(--electron); }
.sw.i.alt { border-top-style: dashed; }
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; }
.tt th,
.tt td { padding: 3px 6px 3px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); vertical-align: top; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt td.sic { color: var(--accent); font-weight: 700; }
.tt tr.cur td { background: color-mix(in srgb, var(--accent) 10%, transparent); }
.ds { margin: 4px 0 0; padding-left: 1.2em; }
.sp { margin: 0; }
</style>

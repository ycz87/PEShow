<script setup lang="ts">
// 1.8-3 选耐压与选电流
//  ① 母线电压滑块：母线电压、裕量与 STTH3012 的 U_RRM 画在一根电压条上，读出倍数与分档
//  ② 幅值与导通比例滑块：二极管的方波电流、平均值与有效值，与手册的电流额定值对照
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import DsRefNote from './DsRefNote.vue'
import { tx } from '../app/settings'
import { STTH, sineRatingNeeded, squareAvg, squareRms, voltClass } from '../devices/power-diode/dsData'
import { UI_DS } from '../devices/power-diode/sections/uiDs'
import { UI } from '../devices/power-diode/sections/ui'

const R = UI_DS.rating

// ① 耐压
const ud = ref(600)
const U_MAX = 1400
const vc = computed(() => voltClass(ud.value, STTH.URRM))
const pct = (u: number) => `${((Math.min(u, U_MAX) / U_MAX) * 100).toFixed(2)}%`

// ② 电流
const amp = ref(20)
const duty = ref(0.5)
const avg = computed(() => squareAvg(amp.value, duty.value))
const rms = computed(() => squareRms(amp.value, duty.value))
const sine = computed(() => sineRatingNeeded(rms.value))
const sameWave = computed(() => Math.abs(duty.value - 0.5) < 1e-6)

/** 方波：两个周期 */
const W = 520
const H = 170
const m = { l: 40, r: 12, t: 12, b: 26 }
const I_MAX = 60
const xw = (t: number) => m.l + (t / 2) * (W - m.l - m.r)
const yw = (i: number) => H - m.b - (i / I_MAX) * (H - m.t - m.b)
const wave = computed(() => {
  const d = duty.value
  const a = yw(amp.value)
  const z = yw(0)
  let s = `M${xw(0)} ${z}`
  for (const k of [0, 1]) s += ` L${xw(k)} ${a} L${xw(k + d)} ${a} L${xw(k + d)} ${z} L${xw(k + 1)} ${z}`
  return s
})
</script>

<template>
  <section class="stage panel ds-rating">
    <DsRefNote />
    <h3 class="part"><Bi :t="R.partU" /></h3>
    <div class="stage-bottom">
      <label class="bias rev">
        <span class="bias-name"><Bi :t="R.bus" /></span>
        <input v-model.number="ud" type="range" min="200" max="1300" step="10" />
        <output class="bias-val">{{ ud }}<small> V</small></output>
      </label>
    </div>
    <div class="pst-grid">
      <div>
        <div class="vbar">
          <i class="v-bus" :style="{ width: pct(ud) }" />
          <i v-if="ud < STTH.URRM" class="v-margin" :style="{ left: pct(ud), width: `calc(${pct(STTH.URRM)} - ${pct(ud)})` }" />
          <i class="v-rated" :style="{ left: pct(STTH.URRM) }" />
          <span class="v-t bus" :style="{ left: pct(ud / 2) }">{{ ud }} V</span>
          <span class="v-t rated" :style="{ left: pct(STTH.URRM) }">{{ tx(R.rated) }} {{ STTH.URRM }} V</span>
        </div>
        <div class="vscale">
          <span v-for="u in [0, 200, 400, 600, 800, 1000, 1200, 1400]" :key="u" :style="{ left: pct(u) }">{{ u }}</span>
        </div>
        <p v-if="ud < STTH.URRM" class="hint"><i class="sw m" /> <Bi :t="R.margin" /></p>
      </div>
      <div class="pst-side">
        <dl class="pst-ro">
          <dt><Bi :t="R.ratio" /></dt>
          <dd><b :class="{ danger: vc.cls === 'over' || vc.cls === 'tight', acc: vc.cls === 'ample' }">{{ vc.ratio.toFixed(2) }}</b> ×</dd>
        </dl>
        <p class="pst-state" :class="{ danger: vc.cls === 'over', warn: vc.cls === 'tight' }"><Bi :t="R.cls[vc.cls]" /></p>
        <table class="tt">
          <thead>
            <tr><th><Bi :t="R.examples" /></th><th>U_RRM</th><th>×</th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, k) in R.exRows" :key="k"><td><Bi :t="r.app" /></td><td>{{ r.dev }}</td><td>{{ r.k }}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="pst-note"><Rich :t="R.noteU" /></div>

    <h3 class="part"><Bi :t="R.partI" /></h3>
    <div class="stage-bottom">
      <label class="bias fwd">
        <span class="bias-name"><Bi :t="R.load" /></span>
        <input v-model.number="amp" type="range" min="5" max="60" step="1" />
        <output class="bias-val">{{ amp }}<small> A</small></output>
      </label>
      <label class="bias fwd">
        <span class="bias-name"><Bi :t="R.duty" /></span>
        <input v-model.number="duty" type="range" min="0.1" max="0.9" step="0.05" />
        <output class="bias-val">{{ duty.toFixed(2) }}</output>
      </label>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="R.wave" /></h3>
        <svg class="wave" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(R.wave)">
          <g class="grid">
            <line v-for="i in [0, 20, 40, 60]" :key="i" :x1="m.l" :x2="W - m.r" :y1="yw(i)" :y2="yw(i)" />
          </g>
          <g class="ticks">
            <text v-for="i in [0, 20, 40, 60]" :key="`t${i}`" :x="m.l - 5" :y="yw(i) + 4" text-anchor="end">{{ i }}</text>
            <text class="axis" :x="m.l - 5" :y="m.t" text-anchor="end">A</text>
            <text class="axis" :x="W - m.r" :y="H - 6" text-anchor="end">{{ tx(R.t) }}</text>
          </g>
          <path class="sq" :d="wave" />
          <line class="avg" :x1="m.l" :x2="W - m.r" :y1="yw(avg)" :y2="yw(avg)" />
          <line class="rms" :x1="m.l" :x2="W - m.r" :y1="yw(rms)" :y2="yw(rms)" />
          <text class="avg-t" :x="W - m.r - 4" :y="yw(avg) + 13" text-anchor="end">{{ tx(R.avg) }} = {{ avg.toFixed(1) }} A</text>
          <text class="rms-t" :x="W - m.r - 4" :y="yw(rms) - 5" text-anchor="end">{{ tx(R.rms) }} = {{ rms.toFixed(1) }} A</text>
        </svg>
      </figure>
      <div class="pst-side">
        <table class="tt chk">
          <thead>
            <tr><th v-for="(h, k) in R.checkHead" :key="k"><Bi :t="h" /></th></tr>
          </thead>
          <tbody>
            <tr>
              <td><Bi :t="R.chkAvg" /></td>
              <td class="num">{{ avg.toFixed(1) }} A</td>
              <td class="num">{{ STTH.IFAV }} A</td>
              <td v-if="sameWave" :class="avg <= STTH.IFAV ? 'ok' : 'bad'"><Bi :t="avg <= STTH.IFAV ? R.ok : R.no" /></td>
              <td v-else class="warn"><Bi :t="R.diffWave" /></td>
            </tr>
            <tr>
              <td><Bi :t="R.chkRms" /></td>
              <td class="num">{{ rms.toFixed(1) }} A</td>
              <td class="num">{{ STTH.IFRMS }} A</td>
              <td :class="rms <= STTH.IFRMS ? 'ok' : 'bad'"><Bi :t="rms <= STTH.IFRMS ? R.ok : R.no" /></td>
            </tr>
            <tr>
              <td><Bi :t="R.chkSine" /></td>
              <td colspan="3"><Bi :t="R.sineNeed" /> {{ sine.lo.toFixed(1) }}–{{ sine.hi.toFixed(1) }} A</td>
            </tr>
          </tbody>
        </table>
        <p v-if="sameWave" class="hint"><Bi :t="R.sameWave" /></p>
      </div>
    </div>
    <div class="pst-note"><Rich :t="R.noteI" /></div>
    <p class="scaled"><Bi :t="UI.scaled.dsRating" /></p>
  </section>
</template>

<style scoped>
.ds-rating { display: flex; flex-direction: column; gap: 10px; }
/* 窄屏：滑块不撑出面板（公共样式的最小宽度 240px 在 320 px 屏上放不下名称 + 读数） */
.ds-rating .bias { min-width: 0; }
.ds-rating .bias input { min-width: 0; }
.part { margin: 4px 0 0; font-size: 1rem; color: var(--accent); }
.vbar { position: relative; height: 54px; margin-top: 22px; border-radius: 8px; background: color-mix(in srgb, var(--ink) 6%, transparent); }
.vbar i { position: absolute; top: 0; bottom: 0; }
.v-bus { left: 0; border-radius: 8px 0 0 8px; background: var(--n-region); opacity: 0.85; }
.v-margin {
  background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--heat-out) 45%, transparent) 0 6px, transparent 6px 12px);
}
.v-rated { width: 3px; margin-left: -1.5px; top: -8px !important; bottom: -8px !important; background: var(--danger); }
.v-t { position: absolute; transform: translateX(-50%); white-space: nowrap; font-size: 0.8rem; font-weight: 700; }
.v-t.bus { top: 17px; color: #fff; }
.v-t.rated { top: -22px; transform: translateX(-100%); padding-right: 4px; color: var(--danger); }
.vscale { position: relative; height: 18px; font-size: 0.7rem; color: var(--ink-soft); }
.vscale span { position: absolute; transform: translateX(-50%); top: 2px; }
.sw.m { display: inline-block; width: 14px; height: 10px; vertical-align: -1px; background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--heat-out) 60%, transparent) 0 3px, transparent 3px 6px); }
.hint { margin: 2px 0 0; font-size: 0.8rem; color: var(--ink-soft); }
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; }
.tt th,
.tt td { padding: 4px 6px 4px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt .num { white-space: nowrap; }
.chk td.ok { color: var(--n-region); font-weight: 700; }
.chk td.bad { color: var(--danger); font-weight: 700; }
.chk td.warn { color: var(--heat-out); font-weight: 700; }
.wave { display: block; width: 100%; height: auto; font-size: 11px; }
.wave text { fill: var(--ink-soft); }
.wave .axis { font-weight: 700; fill: var(--ink); }
.wave .grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.sq { fill: color-mix(in srgb, var(--n-region) 18%, transparent); stroke: var(--n-region); stroke-width: 2.4; }
.avg { stroke: var(--accent); stroke-width: 1.8; stroke-dasharray: 6 4; }
.rms { stroke: var(--danger); stroke-width: 1.8; stroke-dasharray: 2 3; }
.avg-t { fill: var(--accent) !important; font-weight: 700; }
.rms-t { fill: var(--danger) !important; font-weight: 700; }
</style>

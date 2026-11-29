<script setup lang="ts">
// 1.8-4 算损耗与结温：同一个斩波电路例子，STTH3012（硅超快恢复）与 STPSC20H12（SiC 肖特基）对比。
// 开关频率滑块（对数）；左图总损耗随频率（STTH3012 的恢复损耗按 k = 0.5–0.7 画成一条带），右边逐项计算与结温
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import DsRefNote from './DsRefNote.vue'
import { fillBi, tx } from '../app/settings'
import { EX, F_RANGE, K_REC, SICD, STTH, fLimitStth, irmAt, lossSic, lossStth, qrrAt } from '../devices/power-diode/dsData'
import { UI_DS } from '../devices/power-diode/sections/uiDs'
import { UI } from '../devices/power-diode/sections/ui'

const L = UI_DS.loss

/** 滑块是 log10(f)，默认 20 kHz */
const lf = ref(Math.log10(20e3))
const f = computed(() => 10 ** lf.value)
const fTxt = computed(() => (f.value >= 10e3 ? (f.value / 1e3).toFixed(0) : (f.value / 1e3).toFixed(1)))
const s = computed(() => lossStth(f.value))
const c = lossSic()
const qrr = qrrAt(EX.IL)
const irm = irmAt(EX.IL)
const fmt = (w: number) => (w >= 10 ? w.toFixed(0) : w >= 1 ? w.toFixed(1) : w.toFixed(2))
const rng = (r: { lo: number; hi: number }) => `${fmt(r.lo)}–${fmt(r.hi)}`
const limit = fillBi(L.limit, { a: (fLimitStth(K_REC.hi) / 1e3).toFixed(0), b: (fLimitStth(K_REC.lo) / 1e3).toFixed(0) })

// 图：横轴 log f（1–100 kHz），纵轴损耗 0–200 W
const W = 520
const H = 300
const m = { l: 44, r: 14, t: 16, b: 40 }
const P_MAX = 240
const L0 = Math.log10(F_RANGE.min)
const L1 = Math.log10(F_RANGE.max)
const x = (fr: number) => m.l + ((Math.log10(fr) - L0) / (L1 - L0)) * (W - m.l - m.r)
const y = (p: number) => H - m.b - (Math.min(p, P_MAX) / P_MAX) * (H - m.t - m.b)
const FS = Array.from({ length: 41 }, (_, k) => 10 ** (L0 + ((L1 - L0) * k) / 40))
const band = (() => {
  const top = FS.map((fr) => `${x(fr).toFixed(1)} ${y(lossStth(fr).total.hi).toFixed(1)}`)
  const bot = FS.map((fr) => `${x(fr).toFixed(1)} ${y(lossStth(fr).total.lo).toFixed(1)}`).reverse()
  return `M${top.join(' L')} L${bot.join(' L')} Z`
})()
const sicLine = `M${x(F_RANGE.min)} ${y(c.total.lo)} L${x(F_RANGE.max)} ${y(c.total.lo)}`
/** 结温到 175 °C 时允许的损耗 */
const pLimS = (STTH.TjMax - EX.TC) / STTH.Rth
const pLimC = (SICD.TjMax - EX.TC) / SICD.Rth
const TX = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5]
const TY = [0, 60, 120, 180, 240]

// 结温条：100–200 °C
const T0 = 100
const T1 = 225
const tp = (t: number) => `${((Math.min(Math.max(t, T0), T1) - T0) / (T1 - T0)) * 100}%`
</script>

<template>
  <section class="stage panel ds-loss">
    <DsRefNote sic />
    <p class="ex"><Bi :t="L.ex" /></p>
    <div class="stage-bottom">
      <label class="bias fwd">
        <span class="bias-name"><Bi :t="L.f" /></span>
        <input v-model.number="lf" type="range" :min="L0" :max="L1" step="0.01" :aria-valuetext="`${fTxt} kHz`" />
        <output class="bias-val">{{ fTxt }}<small> kHz</small></output>
      </label>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="L.plotTitle" /></h3>
        <svg class="lp" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(L.plotTitle)">
          <g class="grid">
            <line v-for="fr in TX" :key="`x${fr}`" :x1="x(fr)" :x2="x(fr)" :y1="m.t" :y2="H - m.b" />
            <line v-for="p in TY" :key="`y${p}`" :x1="m.l" :x2="W - m.r" :y1="y(p)" :y2="y(p)" />
          </g>
          <g class="ticks">
            <text v-for="fr in TX" :key="`tx${fr}`" :x="x(fr)" :y="H - m.b + 15" text-anchor="middle">{{ fr / 1e3 }}</text>
            <text v-for="p in TY" :key="`ty${p}`" :x="m.l - 6" :y="y(p) + 4" text-anchor="end">{{ p }}</text>
          </g>
          <text class="axis" :x="W - m.r" :y="H - 6" text-anchor="end">{{ tx(L.plotX) }}</text>
          <text class="axis" :x="m.l - 6" :y="m.t - 4" text-anchor="end">{{ tx(L.plotY) }}</text>
          <line class="lim s" :x1="m.l" :x2="W - m.r" :y1="y(pLimS)" :y2="y(pLimS)" />
          <text class="lim-t" :x="m.l + 6" :y="y(pLimS) - 5">{{ tx(fillBi(L.tjLine, { s: pLimS.toFixed(0), c: pLimC.toFixed(0) })) }}</text>
          <path class="band" :d="band" />
          <path class="sic" :d="sicLine" />
          <text class="lab s" :x="x(3e4)" :y="y(lossStth(3e4).total.hi) - 8">STTH3012</text>
          <text class="lab c" :x="x(F_RANGE.max) - 4" :y="y(c.total.lo) - 7" text-anchor="end">STPSC20H12</text>
          <line class="cur" :x1="x(f)" :x2="x(f)" :y1="m.t" :y2="H - m.b" />
          <circle class="dot s" :cx="x(f)" :cy="y((s.total.lo + s.total.hi) / 2)" r="5" />
          <circle class="dot c" :cx="x(f)" :cy="y(c.total.lo)" r="5" />
        </svg>
        <ul class="legend">
          <li><i class="sw band" /><Bi :t="L.recRange" /></li>
        </ul>
      </figure>
      <div class="pst-side">
        <div class="tj">
          <h3 class="panel-title"><Bi :t="L.tj" /></h3>
          <div v-for="d in [{ n: 'STTH3012', lo: s.tj.lo, hi: s.tj.hi }, { n: 'STPSC20H12', lo: c.tj.lo, hi: c.tj.hi }]" :key="d.n" class="tj-row">
            <span class="tj-n">{{ d.n }}</span>
            <div class="tj-bar">
              <i class="tj-fill" :class="{ over: d.hi > STTH.TjMax }" :style="{ width: tp(d.lo) }" />
              <i v-if="d.hi > d.lo" class="tj-rng" :style="{ left: tp(d.lo), width: `calc(${tp(d.hi)} - ${tp(d.lo)})` }" />
              <i class="tj-max" :style="{ left: tp(STTH.TjMax) }" />
            </div>
            <b v-if="d.hi > STTH.TjMax" class="tj-over"><Bi :t="d.lo > STTH.TjMax ? L.over : L.maybe" /></b>
          </div>
          <div class="tj-row" aria-hidden="true">
            <span />
            <div class="tj-axis">
              <span class="tick lo">{{ T0 }} °C</span>
              <span class="tick mx" :style="{ left: tp(STTH.TjMax) }">{{ STTH.TjMax }} °C</span>
              <span class="tick hi">{{ T1 }} °C</span>
            </div>
            <span />
          </div>
        </div>
        <p class="hint"><Bi :t="limit" /></p>
      </div>
    </div>
    <table class="tt">
      <thead>
        <tr><th /><th>STTH3012</th><th>STPSC20H12</th></tr>
      </thead>
      <tbody>
        <tr><td><Bi :t="L.steps[0]" /></td><td>{{ s.cond.toFixed(1) }} W</td><td>{{ c.cond.toFixed(1) }} W</td></tr>
        <tr>
          <td><Bi :t="L.steps[1]" /></td>
          <td><Bi :t="fillBi(L.qrr, { q: (qrr * 1e6).toFixed(1) })" /></td>
          <td><Bi :t="L.qc" /></td>
        </tr>
        <tr><td><Bi :t="L.steps[2]" /></td><td><b class="hot">{{ rng(s.rec) }} W</b></td><td><Bi :t="L.recSic" /></td></tr>
        <tr><td><Bi :t="L.steps[3]" /></td><td>{{ s.rev.toFixed(2) }} W</td><td>{{ c.rev.toFixed(2) }} W</td></tr>
        <tr class="sum"><td><Bi :t="L.steps[4]" /></td><td>{{ rng(s.total) }} W</td><td>{{ c.total.lo.toFixed(1) }} W</td></tr>
        <tr class="sum">
          <td><Bi :t="L.steps[5]" /></td>
          <td :class="{ over: s.tj.hi > STTH.TjMax }">{{ s.tj.lo.toFixed(0) }}–{{ s.tj.hi.toFixed(0) }} °C</td>
          <td>{{ c.tj.lo.toFixed(0) }} °C</td>
        </tr>
        <tr>
          <td><Bi :t="L.steps[6]" /></td>
          <td><Bi :t="fillBi(L.extraStth, { i: irm.toFixed(0) })" /></td>
          <td><Bi :t="L.extraSic" /></td>
        </tr>
      </tbody>
    </table>
    <div class="pst-note"><Rich :t="L.note" /></div>
    <p class="scaled"><Bi :t="UI.scaled.dsLoss" /></p>
  </section>
</template>

<style scoped>
.ds-loss { display: flex; flex-direction: column; gap: 10px; }
/* 窄屏：滑块不撑出面板（公共样式的最小宽度 240px 在 320 px 屏上放不下名称 + 读数） */
.ds-loss .bias { min-width: 0; }
.ds-loss .bias input { min-width: 0; }
.ex { margin: 0; font-size: 0.86rem; }
.lp { display: block; width: 100%; height: auto; font-size: 11.5px; }
.lp text { fill: var(--ink-soft); }
.lp .axis { font-weight: 700; fill: var(--ink); }
.lp .grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.band { fill: color-mix(in srgb, var(--hole) 35%, transparent); stroke: var(--hole); stroke-width: 1.4; }
.sic { stroke: var(--n-region); stroke-width: 3; }
.lab { font-weight: 700; }
.lab.s { fill: var(--hole) !important; }
.lab.c { fill: var(--n-region) !important; }
.lim { stroke: var(--danger); stroke-dasharray: 6 4; stroke-width: 1.4; }
.lim-t { fill: var(--danger) !important; font-size: 10.5px; }
.cur { stroke: var(--ink); stroke-opacity: 0.35; stroke-dasharray: 3 3; }
.dot.s { fill: var(--hole); }
.dot.c { fill: var(--n-region); }
.legend { list-style: none; margin: 4px 0 0; padding: 0; font-size: 0.78rem; color: var(--ink-soft); }
.legend li { display: inline-flex; align-items: center; gap: 6px; }
.sw.band { display: inline-block; width: 18px; height: 10px; background: color-mix(in srgb, var(--hole) 35%, transparent); border: 1.4px solid var(--hole); }
.tt { border-collapse: collapse; font-size: 0.8rem; width: 100%; }
.tt th,
.tt td { padding: 4px 6px 4px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); font-variant-numeric: tabular-nums; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt .sum td { font-weight: 700; }
.tt .hot { color: var(--hole); }
.tt .over { color: var(--danger); }
.tj { display: flex; flex-direction: column; gap: 8px; }
.tj .panel-title { margin: 0; }
.tj-row { display: grid; grid-template-columns: 6.5em minmax(0, 1fr) 5.5em; align-items: center; gap: 8px; font-size: 0.8rem; }
.tj-bar { position: relative; height: 14px; border-radius: 7px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
.tj-bar i { position: absolute; top: 0; bottom: 0; }
.tj-fill { left: 0; border-radius: 7px 0 0 7px; background: var(--heat-out); }
.tj-fill.over { background: var(--danger); }
.tj-rng { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--heat-out) 70%, transparent) 0 4px, transparent 4px 8px); }
.tj-max { width: 2px; top: -4px !important; bottom: -4px !important; background: var(--danger); }
.tj-over { color: var(--danger); font-size: 0.78rem; }
/* 温标与条形共用同一网格列，刻度位置与条内红线一致 */
.tj-axis { position: relative; height: 2.6em; font-size: 0.7rem; color: var(--ink-soft); }
.tj-axis > .tick { position: absolute; top: 0; white-space: nowrap; line-height: 1.2; }
/* 175 °C 单独占第二行：窄屏时不与两端的刻度重叠 */
.tj-axis > .tick.mx { top: 1.35em; }
.tj-axis > .lo { left: 0; }
.tj-axis > .hi { right: 0; }
.tj-axis > .mx { transform: translateX(-50%); color: var(--danger); }
.hint { margin: 0; font-size: 0.8rem; color: var(--ink-soft); }
</style>

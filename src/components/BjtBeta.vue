<script setup lang="ts">
// 2.3-3 电流增益与饱和压降：左 h_FE–I_C（U_CE = 5 V），右 U_CE(sat)–I_C（I_C/I_B = 5），双对数。
// 曲线是示例模型，圆点是 MJE13007 手册典型曲线的读点；左图的虚线只计韦伯斯特效应（基区大注入），
// 它与实线之间的下降来自准饱和。拖动 I_C（对数滑块）看读数
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { logScale, logTicks, pow10Label, toPath } from '../app/chartAxis'
import { gainAt, uceAt, websterGain } from '../engine/physics/bjt'
import { DS, gainCurves } from '../devices/power-bjt/staticData'
import { UI_STATIC as U } from '../devices/power-bjt/sections/uiStatic'

const W = 300
const H = 230
const m = { l: 40, r: 10, t: 12, b: 32 }
const I0 = 0.05
const I1 = 10
const X = logScale(I0, I1, m.l, W - m.r)
const xt = logTicks(I0, I1)
const Yh = logScale(1, 100, H - m.b, m.t)
const Yv = logScale(0.01, 10, H - m.b, m.t)
const ht = logTicks(1, 100)
const vt = logTicks(0.01, 10)

const cur = gainCurves()
const hPath = toPath(cur.hfe, X, Yh)
const wPath = toPath(cur.web, X, Yh)
/** 两线之间（准饱和造成的下降）的填充 */
const gapPath = `${wPath} L${[...cur.hfe].reverse().map(([i, v]) => `${X(i).toFixed(1)},${Yh(v).toFixed(1)}`).join(' L')} Z`
const vPath = toPath(cur.vsat, X, Yv)

/** 对数滑块：0…100 → 0.1…10 A */
const k = ref(70)
const ic = computed(() => 0.1 * 100 ** (k.value / 100))
const g = computed(() => gainAt(ic.value, 5))
const s = computed(() => uceAt(ic.value, ic.value / 5))
/** 手册读点的对数插值 */
function dsAt(pts: [number, number][], I: number) {
  if (I < pts[0][0] || I > pts[pts.length - 1][0]) return null
  for (let j = 1; j < pts.length; j++) {
    const [i1, v1] = pts[j - 1]
    const [i2, v2] = pts[j]
    if (I <= i2) {
      const f = Math.log(I / i1) / Math.log(i2 / i1)
      return Math.exp(Math.log(v1) + f * Math.log(v2 / v1))
    }
  }
  return null
}
const dsH = computed(() => dsAt(DS.hfe, ic.value))
const dsV = computed(() => dsAt(DS.vsat, ic.value))
const XT = [0.1, 1, 10]
</script>

<template>
  <section class="stage panel">
    <p class="scaled"><Bi :t="U.ref" /></p>
    <div class="pst-grid even">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.beta.hfeTitle" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.beta.hfeTitle)">
          <g class="grid">
            <line v-for="v in xt.minors" :key="'mx' + v" :x1="X(v)" :x2="X(v)" :y1="m.t" :y2="H - m.b" class="minor" />
            <line v-for="e in xt.majors" :key="'gx' + e" :x1="X(10 ** e)" :x2="X(10 ** e)" :y1="m.t" :y2="H - m.b" />
            <line v-for="e in ht.majors" :key="'gy' + e" :x1="m.l" :x2="W - m.r" :y1="Yh(10 ** e)" :y2="Yh(10 ** e)" />
            <line v-for="v in ht.minors" :key="'my' + v" :x1="m.l" :x2="W - m.r" :y1="Yh(v)" :y2="Yh(v)" class="minor" />
          </g>
          <g class="ticks">
            <text v-for="v in XT" :key="'tx' + v" :x="X(v)" :y="H - m.b + 15" text-anchor="middle">{{ v }}</text>
            <text v-for="e in ht.majors" :key="'ty' + e" :x="m.l - 5" :y="Yh(10 ** e) + 4" text-anchor="end">{{ pow10Label(e) }}</text>
            <text :x="W - m.r" :y="H - 3" text-anchor="end" class="axis-name">I_C（A）</text>
          </g>
          <path :d="gapPath" class="gap" />
          <path :d="wPath" class="web" />
          <path :d="hPath" class="model" />
          <circle v-for="([i, v], j) in DS.hfe" :key="'d' + j" :cx="X(i)" :cy="Yh(v)" r="3.6" class="ds" />
          <line :x1="X(ic)" :x2="X(ic)" :y1="m.t" :y2="H - m.b" class="cursor" />
          <circle :cx="X(ic)" :cy="Yh(g.hFE)" r="5.5" class="opdot" />
        </svg>
      </figure>
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.beta.vsatTitle" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.beta.vsatTitle)">
          <g class="grid">
            <line v-for="v in xt.minors" :key="'mx' + v" :x1="X(v)" :x2="X(v)" :y1="m.t" :y2="H - m.b" class="minor" />
            <line v-for="e in xt.majors" :key="'gx' + e" :x1="X(10 ** e)" :x2="X(10 ** e)" :y1="m.t" :y2="H - m.b" />
            <line v-for="e in vt.majors" :key="'gy' + e" :x1="m.l" :x2="W - m.r" :y1="Yv(10 ** e)" :y2="Yv(10 ** e)" />
          </g>
          <g class="ticks">
            <text v-for="v in XT" :key="'tx' + v" :x="X(v)" :y="H - m.b + 15" text-anchor="middle">{{ v }}</text>
            <text v-for="e in vt.majors" :key="'ty' + e" :x="m.l - 5" :y="Yv(10 ** e) + 4" text-anchor="end">{{ pow10Label(e) }}</text>
            <text :x="W - m.r" :y="H - 3" text-anchor="end" class="axis-name">I_C（A）</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">V</text>
          </g>
          <path :d="vPath" class="model" />
          <circle v-for="([i, v], j) in DS.vsat" :key="'d' + j" :cx="X(i)" :cy="Yv(v)" r="3.6" class="ds" />
          <line :x1="X(ic)" :x2="X(ic)" :y1="m.t" :y2="H - m.b" class="cursor" />
          <circle v-if="s" :cx="X(ic)" :cy="Yv(s.Uce)" r="5.5" class="opdot" />
        </svg>
      </figure>
    </div>
    <ul class="keys chartkeys">
      <li><i class="sw model" /><Bi :t="U.beta.model" /></li>
      <li><i class="sw web" /><Bi :t="U.beta.web" /></li>
      <li><i class="gapbox" /><Bi :t="U.beta.gap" /></li>
      <li><i class="dsdot" /><Bi :t="U.beta.ds" /></li>
    </ul>

    <div class="pst-grid">
      <label class="bias fwd">
        <span class="bias-name"><Bi :t="U.beta.ic" /></span>
        <input v-model.number="k" type="range" min="0" max="100" step="1" />
        <output class="bias-val">{{ ic < 1 ? ic.toFixed(2) : ic.toFixed(1) }}<small> A</small></output>
      </label>
      <dl class="pst-ro">
        <dt>h_FE</dt>
        <dd><b class="acc">{{ g.hFE.toFixed(1) }}</b><small v-if="dsH">（{{ tx(U.beta.ds) }} {{ dsH.toFixed(1) }}）</small></dd>
        <dt><Bi :t="U.beta.webRo" /></dt>
        <dd><b>{{ websterGain(ic).toFixed(1) }}</b></dd>
        <dt><Bi :t="U.beta.ib" /></dt>
        <dd><b>{{ (ic / g.hFE).toFixed(ic / g.hFE < 0.1 ? 3 : 2) }}</b> A</dd>
        <dt>U_CE(sat)</dt>
        <dd><b class="pot">{{ s ? s.Uce.toFixed(2) : '—' }}</b> V<small v-if="dsV">（{{ tx(U.beta.ds) }} {{ dsV.toFixed(2) }}）</small></dd>
      </dl>
    </div>
    <p class="pst-note"><Bi :t="U.beta.why" /></p>
  </section>
</template>

<style scoped>
.minor { stroke-opacity: 0.04; }
.model { fill: none; stroke: var(--electron); stroke-width: 2.6; }
.ds { fill: var(--heat-out); stroke: var(--line); stroke-width: 1; }
.cursor { stroke: var(--accent); stroke-width: 1.4; stroke-dasharray: 4 4; }
.opdot { fill: var(--accent); stroke: var(--line); stroke-width: 2; }
.sw.model { border-color: var(--electron); }
.web { fill: none; stroke: var(--electron); stroke-width: 1.8; stroke-dasharray: 6 4; opacity: 0.8; }
.gap { fill: var(--hole); fill-opacity: 0.16; stroke: none; }
.sw.web { border-top-style: dashed; border-color: var(--electron); }
.gapbox { width: 14px; height: 10px; background: color-mix(in srgb, var(--hole) 30%, transparent); display: inline-block; }
.dsdot { width: 9px; height: 9px; border-radius: 50%; background: var(--heat-out); display: inline-block; }
.chartkeys { list-style: none; margin: 0; padding: 0; display: flex; gap: 16px; font-size: 0.78rem; color: var(--ink-soft); }
.chartkeys li { display: inline-flex; align-items: center; gap: 6px; }
.chartkeys .sw { width: 20px; height: 0; border-top: 3px solid; }
.pst-ro small { color: var(--ink-soft); margin-left: 0.3em; }
</style>

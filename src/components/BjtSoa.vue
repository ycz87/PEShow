<script setup lang="ts">
// 2.5-1 正偏安全工作区（双对数）：直流边界取"最大电流 8 A、80 W 发热限、手册图 6 直流线"三者中最小的，按限制它的那条边分段着色；
// 图 6 的直流线（读图）另画成细点线，5 ms、1 ms 脉冲边界画成虚线。拖动 U_CE、I_C（对数滑块）移动工作点，读出是否在直流安全工作区内、被哪条边限制
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { logScale, logTicks, pow10Label, toPath } from '../app/chartAxis'
import { DC_EDGES, FBSOA_1MS, FBSOA_5MS, FIG6_DC, P_THERMAL, U_CEO_DS, dcLimit, soaLimit } from '../devices/power-bjt/soaData'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.fb
const W = 560
const H = 380
const m = { l: 48, r: 14, t: 14, b: 34 }
const U0 = 5
const X = logScale(U0, 1000, m.l, W - m.r)
const Y = logScale(0.01, 100, H - m.b, m.t)
const xt = logTicks(U0, 1000)
const yt = logTicks(0.01, 100)
const XT = [5, 10, 20, 50, 100, 200, 500, 1000]

/** 直流边界按电压取点（双对数下取点要密），分三段（电流上限 / 发热 / 二次击穿），加上 U_CEO 的竖线 */
const seg = (lo: number, hi: number) => {
  const pts: [number, number][] = []
  for (let k = 0; k <= 40; k++) {
    const u = lo * (hi / lo) ** (k / 40)
    pts.push([u, dcLimit(Math.min(u, U_CEO_DS - 1e-6))])
  }
  return toPath(pts, X, Y)
}
const dc = {
  wire: seg(U0, DC_EDGES.wire),
  thermal: seg(DC_EDGES.wire, DC_EDGES.thermal),
  sb: seg(DC_EDGES.thermal, U_CEO_DS),
  uceo: `M${X(U_CEO_DS)} ${Y(dcLimit(U_CEO_DS - 1e-6))} V${Y(0.01)}`,
}
const close = (pts: [number, number][]) => toPath(pts, X, Y) + ` V${Y(0.01)}`
const p5 = close(FBSOA_5MS)
const p1 = close(FBSOA_1MS)
const fig = toPath(FIG6_DC, X, Y)
const p80 = toPath([[U0, P_THERMAL / U0], [400, P_THERMAL / 400]], X, Y)
const area = (() => {
  const pts: [number, number][] = []
  for (let k = 0; k <= 80; k++) {
    const u = U0 * (U_CEO_DS / U0) ** (k / 80)
    pts.push([u, dcLimit(Math.min(u, U_CEO_DS - 1e-6))])
  }
  return toPath(pts, X, Y) + ` L${X(U_CEO_DS)} ${Y(0.01)} L${X(U0)} ${Y(0.01)} Z`
})()

/** 对数滑块 0…100 */
const ku = ref(70)
const ki = ref(37)
const uce = computed(() => U0 * 200 ** (ku.value / 100))
const ic = computed(() => 0.01 * 10000 ** (ki.value / 100))
const limit = computed(() => soaLimit(uce.value))
const inside = computed(() => ic.value <= dcLimit(uce.value))
const fmt = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(3))
</script>

<template>
  <section class="stage panel">
    <p class="scaled"><Bi :t="US.ref" /></p>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.title" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.title)">
          <path :d="area" class="area" />
          <g class="grid">
            <line v-for="v in xt.minors" :key="'mx' + v" :x1="X(v)" :x2="X(v)" :y1="m.t" :y2="H - m.b" class="minor" />
            <line v-for="e in xt.majors" :key="'gx' + e" :x1="X(10 ** e)" :x2="X(10 ** e)" :y1="m.t" :y2="H - m.b" />
            <line v-for="e in yt.majors" :key="'gy' + e" :x1="m.l" :x2="W - m.r" :y1="Y(10 ** e)" :y2="Y(10 ** e)" />
            <line v-for="v in yt.minors" :key="'my' + v" :x1="m.l" :x2="W - m.r" :y1="Y(v)" :y2="Y(v)" class="minor" />
          </g>
          <g class="ticks">
            <text v-for="u in XT" :key="'tx' + u" :x="X(u)" :y="H - m.b + 16" text-anchor="middle">{{ u }}</text>
            <text v-for="e in yt.majors" :key="'ty' + e" :x="m.l - 5" :y="Y(10 ** e) + 4" text-anchor="end">{{ pow10Label(e) }}</text>
            <text :x="W - m.r" :y="H - 3" text-anchor="end" class="axis-name">U_CE（V）</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">I_C（A）</text>
          </g>
          <path :d="p80" class="p80" />
          <path :d="fig" class="fig" />
          <path :d="p1" class="pulse" />
          <path :d="p5" class="pulse ms5" />
          <path :d="dc.wire" class="dc wire" :class="{ hl: limit === 'wire' }" />
          <path :d="dc.thermal" class="dc thermal" :class="{ hl: limit === 'thermal' }" />
          <path :d="dc.sb" class="dc sb" :class="{ hl: limit === 'sb' }" />
          <path :d="dc.uceo" class="dc uceo" :class="{ hl: limit === 'uceo' }" />
          <text :x="X(70)" :y="Y(13) - 6" class="lab">{{ tx(U.ms1) }}</text>
          <text :x="X(28)" :y="Y(2.5)" class="lab">{{ tx(U.ms5) }}</text>
          <text :x="X(150)" :y="Y(0.045)" class="lab dc-t">{{ tx(U.dc) }}</text>
          <text :x="X(150)" :y="Y(P_THERMAL / 150) - 6" class="lab p80-t">{{ tx(U.p80) }}</text>
          <g class="op" :transform="`translate(${X(uce)} ${Y(ic)})`">
            <circle r="11" class="halo" :class="{ bad: !inside }" />
            <circle r="6.5" class="dot" :class="{ bad: !inside }" />
          </g>
        </svg>
        <ul class="keys">
          <li><i class="sw wire" /><Bi :t="U.limits.wire" /></li>
          <li><i class="sw thermal" /><Bi :t="U.limits.thermal" /></li>
          <li><i class="sw sb" /><Bi :t="U.limits.sb" /></li>
          <li><i class="sw p80" /><Bi :t="U.p80" /></li>
          <li><i class="sw fig" /><Bi :t="U.fig" /></li>
        </ul>
      </figure>
      <div class="pst-side">
        <label class="bias rev">
          <span class="bias-name"><Bi :t="U.u" /></span>
          <input v-model.number="ku" type="range" min="0" max="100" step="0.5" />
          <output class="bias-val">{{ fmt(uce) }}<small> V</small></output>
        </label>
        <label class="bias fwd">
          <span class="bias-name"><Bi :t="U.i" /></span>
          <input v-model.number="ki" type="range" min="0" max="100" step="0.5" />
          <output class="bias-val">{{ fmt(ic) }}<small> A</small></output>
        </label>
        <dl class="pst-ro">
          <dt><Bi :t="U.p" /></dt>
          <dd><b>{{ fmt(uce * ic) }}</b> W</dd>
          <dt><Bi :t="U.edge" /></dt>
          <dd><b class="pot"><Bi :t="U.limits[limit]" /></b></dd>
          <dt><Bi :t="U.dc" /></dt>
          <dd><b>{{ fmt(dcLimit(uce)) }}</b> A</dd>
        </dl>
        <p class="pst-state" :class="inside ? '' : 'danger'"><Bi :t="inside ? U.inside : U.outside" /></p>
        <p class="pst-note"><Bi :t="U.explain[limit]" /></p>
      </div>
    </div>
    <p class="pst-note"><Bi :t="U.note" /></p>
  </section>
</template>

<style scoped>
.minor { stroke-opacity: 0.035; }
.area { fill: color-mix(in srgb, var(--accent) 12%, transparent); }
.dc { fill: none; stroke-width: 3.2; stroke-linejoin: round; }
.dc.hl { stroke-width: 5.5; }
.dc.wire, .sw.wire { stroke: var(--electron); border-color: var(--electron); }
.dc.thermal, .sw.thermal { stroke: var(--heat-out); border-color: var(--heat-out); }
.dc.sb, .sw.sb { stroke: var(--danger); border-color: var(--danger); }
.dc.uceo { stroke: var(--ink); }
.pulse { fill: none; stroke: var(--ink-soft); stroke-width: 1.6; stroke-dasharray: 6 4; }
.pulse.ms5 { stroke-dasharray: 2 4; }
.p80 { fill: none; stroke: var(--ink-soft); stroke-width: 1.2; opacity: 0.7; }
.sw.p80 { border-color: var(--ink-soft); }
.fig { fill: none; stroke: var(--ink-soft); stroke-width: 1.4; stroke-dasharray: 1 4; stroke-linecap: round; }
.sw.fig { border-color: var(--ink-soft); border-top-style: dotted; }
.lab { font-size: 11px; font-weight: 700; fill: var(--ink-soft); }
.dc-t { fill: var(--danger); }
.op .halo.bad, .op .dot.bad { fill: var(--danger); }
</style>

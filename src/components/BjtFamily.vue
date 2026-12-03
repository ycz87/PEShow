<script setup lang="ts">
// 2.3-1 输出特性与四个区：以 I_B 为参数的 I_C–U_CE 曲线族（示例模型），底色分出饱和、准饱和、放大三个区，
// 横轴底边一条窄带是截止区（I_B = 0）。拖动基极电流、U_CE（或直接在图上拖），工作点与读数跟着变；
// 点下方的区名看解释（默认解释工作点所在的区）
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { toPath } from '../app/chartAxis'
import { useSlider } from '../app/useSlider'
import { pointIb } from '../engine/physics/bjt'
import { FAMILY, outputCurve, regionEdges, regionOf, type Region } from '../devices/power-bjt/staticData'
import { UI_STATIC as U } from '../devices/power-bjt/sections/uiStatic'

const W = 560
const H = 360
const m = { l: 46, r: 16, t: 16, b: 40 }
const X = (u: number) => m.l + (u / FAMILY.uMax) * (W - m.l - m.r)
const Y = (i: number) => H - m.b - (Math.min(i, FAMILY.iMax * 1.02) / FAMILY.iMax) * (H - m.t - m.b)
const XT = [0, 5, 10, 15, 20]
const YT = [0, 2, 4, 6, 8, 10, 12]

const family = FAMILY.ibs.map((ib) => ({ ib, d: toPath(outputCurve(ib), X, Y), end: pointIb(ib, FAMILY.uMax).Ic }))
const edges = regionEdges()
/** 三个区的底色：饱和在最左（0 到饱和分界），准饱和在两条分界之间，放大在右 */
const zones = (() => {
  const top = edges.quasi[edges.quasi.length - 1][1]
  const sat = [[0, 0] as [number, number], ...edges.sat, [0, top] as [number, number]]
  const quasi = [[0, 0] as [number, number], ...edges.quasi, ...[...edges.sat].reverse()]
  const active = [...edges.quasi, [FAMILY.uMax, top] as [number, number], [FAMILY.uMax, 0] as [number, number], [0, 0] as [number, number]]
  const poly = (pts: [number, number][]) => pts.map(([u, i]) => `${X(u).toFixed(1)},${Y(i).toFixed(1)}`).join(' ')
  return { sat: poly(sat), quasi: poly(quasi), active: poly(active) }
})()

const ib = ref(0.35)
const uce = ref(8)
const ibSlider = useSlider(() => ib.value, (v) => (ib.value = v))
const uSlider = useSlider(() => uce.value, (v) => (uce.value = v))
const sel = computed(() => (ib.value > 0 ? toPath(outputCurve(ib.value, 70), X, Y) : `M${X(0)} ${Y(0)} H${X(FAMILY.uMax)}`))
const op = computed(() => (ib.value > 0 ? pointIb(ib.value, uce.value) : null))
const region = computed<Region>(() => (op.value ? regionOf(op.value, ib.value) : 'cutoff'))
const picked = ref<Region | null>(null)
const shown = computed(() => picked.value ?? region.value)
const REGIONS: Region[] = ['cutoff', 'active', 'quasi', 'sat']

/** 图上拖动：横向改 U_CE */
const dragging = ref(false)
function onDrag(e: PointerEvent) {
  const box = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
  const x = ((e.clientX - box.left) / box.width) * W
  uce.value = Math.round(Math.min(FAMILY.uMax, Math.max(0.1, ((x - m.l) / (W - m.l - m.r)) * FAMILY.uMax)) * 10) / 10
}
</script>

<template>
  <section class="stage panel">
    <p class="scaled"><Bi :t="U.ref" /></p>
    <div class="pst-grid">
      <figure class="chart sp">
        <svg
          class="plot drag"
          :viewBox="`0 0 ${W} ${H}`"
          role="img"
          :aria-label="tx(U.axis.ic)"
          @pointerdown="dragging = true; ($event.currentTarget as Element).setPointerCapture($event.pointerId); onDrag($event)"
          @pointermove="dragging && onDrag($event)"
          @pointerup="dragging = false"
          @pointercancel="dragging = false"
        >
          <polygon :points="zones.active" class="zone active" :class="{ hl: shown === 'active' }" />
          <polygon :points="zones.quasi" class="zone quasi" :class="{ hl: shown === 'quasi' }" />
          <polygon :points="zones.sat" class="zone sat" :class="{ hl: shown === 'sat' }" />
          <!-- 截止区：I_B = 0 时只有漏电流，就是贴着横轴的那条线 -->
          <line :x1="X(0)" :x2="X(FAMILY.uMax)" :y1="Y(0) - 3" :y2="Y(0) - 3" class="cutline" :class="{ hl: shown === 'cutoff' }" />
          <g class="grid">
            <line v-for="u in XT" :key="'gx' + u" :x1="X(u)" :x2="X(u)" :y1="Y(0)" :y2="Y(FAMILY.iMax)" />
            <line v-for="i in YT" :key="'gy' + i" :x1="X(0)" :x2="X(FAMILY.uMax)" :y1="Y(i)" :y2="Y(i)" />
          </g>
          <g class="ticks">
            <text v-for="u in XT" :key="'tx' + u" :x="X(u)" :y="H - m.b + 16" text-anchor="middle">{{ u }}</text>
            <text v-for="i in YT" :key="'ty' + i" :x="m.l - 6" :y="Y(i) + 4" text-anchor="end">{{ i }}</text>
            <text :x="X(FAMILY.uMax)" :y="H - 6" text-anchor="end" class="axis-name">{{ tx(U.axis.uce) }}</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">{{ tx(U.axis.ic) }}</text>
          </g>
          <path :d="toPath(edges.quasi, X, Y)" class="edge q" />
          <path :d="toPath(edges.sat, X, Y)" class="edge s" />
          <g class="fam">
            <path v-for="f in family" :key="f.ib" :d="f.d" />
            <text v-for="f in family" :key="'l' + f.ib" :x="X(FAMILY.uMax) - 4" :y="Y(f.end) - 5" text-anchor="end">{{ f.ib }} A</text>
          </g>
          <path :d="sel" class="sel" />
          <text :x="X(10.5)" :y="Y(0) - 10" class="zl">{{ tx(U.regions.cutoff) }}（I_B = 0）</text>
          <g v-if="op" class="op" :transform="`translate(${X(uce)} ${Y(op.Ic)})`">
            <circle r="11" class="halo" />
            <circle r="6.5" class="dot" />
          </g>
        </svg>
        <p class="note"><Bi :t="U.familyNote" /></p>
      </figure>

      <div class="pst-side">
        <dl class="pst-ro">
          <dt><Bi :t="U.ro.ic" /></dt>
          <dd><b class="acc">{{ op ? op.Ic.toFixed(2) : '≈ 0' }}</b> A</dd>
          <dt><Bi :t="U.ro.ube" /></dt>
          <dd><b>{{ op ? op.Ube.toFixed(2) : '—' }}</b> V</dd>
          <dt><Bi :t="U.ro.beta" /></dt>
          <dd><b>{{ op ? (op.Ic / ib).toFixed(1) : '—' }}</b></dd>
          <dt><Bi :t="U.ro.ubci" /></dt>
          <dd><b :class="op && op.Ubci >= 0 ? 'danger' : ''">{{ op ? (op.Ubci >= 0 ? tx(U.ro.fwd) : tx(U.ro.rev)) : '—' }}</b></dd>
          <dt><Bi :t="U.ro.region" /></dt>
          <dd><b class="pot"><Bi :t="U.regions[region]" /></b></dd>
        </dl>
        <label class="bias fwd">
          <span class="bias-name"><Bi :t="U.ib" /></span>
          <input type="range" min="0" max="0.8" step="0.01" :value="ibSlider.shown" @input="ibSlider.input" @change="ibSlider.release" />
          <output class="bias-val">{{ ib.toFixed(2) }}<small> A</small></output>
        </label>
        <label class="bias rev">
          <span class="bias-name"><Bi :t="U.uce" /></span>
          <input type="range" min="0.1" :max="FAMILY.uMax" step="0.1" :value="uSlider.shown" @input="uSlider.input" @change="uSlider.release" />
          <output class="bias-val">{{ uce.toFixed(1) }}<small> V</small></output>
        </label>
      </div>
    </div>

    <div class="seg regions" role="group" :aria-label="tx(U.pickRegion)">
      <button v-for="r in REGIONS" :key="r" :aria-pressed="shown === r" @click="picked = picked === r ? null : r"><Bi :t="U.regions[r]" /></button>
    </div>
    <p class="pst-note"><b><Bi :t="U.regions[shown]" /></b>　<Bi :t="U.explain[shown]" /></p>
  </section>
</template>

<style scoped>
.zone { opacity: 0.16; transition: opacity 0.2s; }
.zone.hl { opacity: 0.34; }
.zone.sat { fill: var(--accent); }
.zone.quasi { fill: var(--heat-out); }
.zone.active { fill: var(--field); }
.cutline { stroke: var(--ink-soft); stroke-width: 6; opacity: 0.45; stroke-linecap: round; }
.cutline.hl { stroke: var(--accent); opacity: 0.9; }
.edge { fill: none; stroke-width: 1.6; stroke-dasharray: 5 4; }
.edge.q { stroke: var(--heat-out); }
.edge.s { stroke: var(--accent); }
.fam path { fill: none; stroke: var(--ink-soft); stroke-width: 1.6; }
.fam text { font-size: 10.5px; fill: var(--ink-soft); }
.sel { fill: none; stroke: var(--electron); stroke-width: 3.2; stroke-linejoin: round; }
.zl { font-size: 11px; font-weight: 700; fill: var(--ink-soft); }
.note { margin: 0; font-size: 0.78rem; color: var(--ink-soft); }
.regions { align-self: flex-start; flex-wrap: wrap; }
.axis-name { font-weight: 700; }
</style>

<script setup lang="ts">
// 1.7-4 ① 示例 SiC 肖特基的正向特性：25 °C（虚线）与当前结温（实线），标出与 25 °C 曲线的交点和额定电流
import { computed } from 'vue'
import { fillBi, tx } from '../app/settings'
import { SIC, crossSic } from '../engine/physics/sic'
import { SIC_FWD, sicFwdCurve } from '../devices/power-diode/sicData'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'

const props = defineProps<{ t: number }>()

const W = 520
const H = 320
const m = { l: 46, r: 14, t: 16, b: 40 }
const x = (u: number) => m.l + (Math.min(u, SIC_FWD.uMax) / SIC_FWD.uMax) * (W - m.l - m.r)
const y = (i: number) => H - m.b - (Math.min(i, SIC_FWD.iMax) / SIC_FWD.iMax) * (H - m.t - m.b)
const TX = [0, 0.5, 1, 1.5, 2, 2.5, 3]
const TY = [0, 15, 30, 45, 60]
const RATED = SIC.IF

const path = (tC: number) => sicFwdCurve(tC).map((p, k) => `${k ? 'L' : 'M'}${x(p.u).toFixed(1)} ${y(p.i).toFixed(1)}`).join(' ')
const ref25 = path(25)
const main = computed(() => path(props.t))
const cross = computed(() => {
  if (props.t <= 25) return null
  const i = crossSic(props.t)
  return i === null ? null : { i, u: SIC.forward(i, 25).U }
})
const op = computed(() => ({ hot: SIC.forward(RATED, props.t).U, cold: SIC.forward(RATED, 25).U }))
</script>

<template>
  <svg class="fwd" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(U.temp.plotTitle)">
    <g class="grid">
      <line v-for="u in TX" :key="`x${u}`" :x1="x(u)" :x2="x(u)" :y1="m.t" :y2="H - m.b" />
      <line v-for="i in TY" :key="`y${i}`" :x1="m.l" :x2="W - m.r" :y1="y(i)" :y2="y(i)" />
    </g>
    <g class="ticks">
      <text v-for="u in TX" :key="`tx${u}`" :x="x(u)" :y="H - m.b + 15" text-anchor="middle">{{ u }}</text>
      <text v-for="i in TY" :key="`ty${i}`" :x="m.l - 6" :y="y(i) + 4" text-anchor="end">{{ i }}</text>
    </g>
    <text class="axis" :x="W - m.r" :y="H - 6" text-anchor="end">{{ tx(U.temp.x) }}</text>
    <text class="axis" :x="m.l - 6" :y="m.t - 4" text-anchor="end">{{ tx(U.temp.y) }}</text>
    <line class="rated" :x1="m.l" :x2="W - m.r" :y1="y(RATED)" :y2="y(RATED)" />
    <text class="rated-t" :x="m.l + 6" :y="y(RATED) - 5">{{ tx(U.temp.rated) }}</text>
    <path class="c25" :d="ref25" />
    <path class="cT" :d="main" />
    <g v-if="cross" class="cross">
      <circle :cx="x(cross.u)" :cy="y(cross.i)" r="4.5" />
      <text :x="x(cross.u) + 8" :y="y(cross.i) + 14">{{ tx(fillBi(U.temp.cross, { i: cross.i.toFixed(1) })) }}</text>
    </g>
    <g class="op">
      <circle class="cold" :cx="x(op.cold)" :cy="y(RATED)" r="4" />
      <circle v-if="t > 25" class="hot" :cx="x(op.hot)" :cy="y(RATED)" r="5" />
    </g>
  </svg>
</template>

<style scoped>
.fwd { display: block; width: 100%; height: auto; font-size: 11.5px; }
.fwd text { fill: var(--ink-soft); }
.grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.axis { font-weight: 700; fill: var(--ink) !important; }
.rated { stroke: var(--ink); stroke-opacity: 0.35; stroke-dasharray: 4 4; }
.rated-t { font-size: 10.5px; }
.c25 { fill: none; stroke: var(--ink-soft); stroke-width: 1.8; stroke-dasharray: 6 4; }
.cT { fill: none; stroke: var(--danger); stroke-width: 2.6; }
.cross circle { fill: var(--accent); }
.cross text { fill: var(--accent) !important; font-weight: 700; }
.op .cold { fill: var(--ink-soft); }
.op .hot { fill: var(--danger); }
</style>

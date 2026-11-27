<script setup lang="ts">
// 1.6-4 代价 ②：耐压–正向压降（100 A/cm²、25 °C）。漂移区按耐压设计（Baliga，平行平面）：
// 肖特基 = 坎上的压降 + 漂移区欧姆压降（没有电导调制）；PiN 取同样漂移区的 1.1 模型（有电导调制）。
// 标出交点与当前耐压（滑块），以及两只真实硅肖特基的手册值（25 °C 最大，额定电流，只作位置参照）
import { computed } from 'vue'
import { fillBi, tx } from '../app/settings'
import { skyAtBV } from '../engine/physics/schottky'
import { BV_PARTS, BV_RANGE, bvCross, bvCurves, pinAtBV } from '../devices/power-diode/skyData'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'

const props = defineProps<{ bv: number }>()

const W = 520
const H = 300
const m = { l: 46, r: 16, t: 18, b: 40 }
/** 纵轴到 6 V：600 V 时肖特基约 5.5 V，整条曲线都画得下 */
const U_MAX = 6
const x = (bv: number) => m.l + ((bv - BV_RANGE.min) / (BV_RANGE.max - BV_RANGE.min)) * (W - m.l - m.r)
const y = (u: number) => H - m.b - (Math.min(u, U_MAX) / U_MAX) * (H - m.t - m.b)
const TX = [50, 100, 200, 300, 400, 500, 600]
const TY = [0, 1, 2, 3, 4, 5, 6]

const pts = bvCurves()
const path = (k: 'sky' | 'pin' | 'ub') => {
  let d = ''
  for (const p of pts) {
    d += `${d ? 'L' : 'M'}${x(p.bv).toFixed(1)} ${y(p[k]).toFixed(1)}`
    if (p[k] > U_MAX) break
  }
  return d
}
const lines = { sky: path('sky'), pin: path('pin'), ub: path('ub') }
const cx = bvCross()
const cross = { x: x(cx), y: y(pinAtBV(cx)) }
/** 文字随语言设置更新（tx 读当前语言，放在 computed 里） */
const crossText = computed(() => tx(fillBi(U.costs.cross, { v: cx.toFixed(0) })))
const partText = (p: (typeof BV_PARTS)[number]) => tx(fillBi(U.costs.dsPart, { n: p.name, u: p.uf, i: p.i, t: p.temp }))
const op = computed(() => {
  const s = skyAtBV(props.bv)
  return { x: x(props.bv), sky: y(s.U), pin: y(pinAtBV(props.bv)), over: s.U > U_MAX }
})
</script>

<template>
  <svg class="plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(U.costs.bvTitle)">
    <g class="grid">
      <line v-for="v in TX" :key="'gx' + v" :x1="x(v)" :x2="x(v)" :y1="m.t" :y2="H - m.b" />
      <line v-for="u in TY" :key="'gy' + u" :x1="m.l" :x2="W - m.r" :y1="y(u)" :y2="y(u)" />
    </g>
    <g class="ticks">
      <text v-for="v in TX" :key="'tx' + v" :x="x(v)" :y="H - m.b + 15" text-anchor="middle">{{ v }}</text>
      <text v-for="u in TY" :key="'ty' + u" :x="m.l - 6" :y="y(u) + 4" text-anchor="end">{{ u }}</text>
      <text :x="W - m.r" :y="H - 6" text-anchor="end" class="axis-name">{{ tx(U.costs.bvX) }}</text>
      <text :x="m.l + 6" :y="m.t + 4" class="axis-name">{{ tx(U.costs.bvY) }}</text>
    </g>
    <g class="axis">
      <line :x1="m.l" :x2="W - m.r" :y1="H - m.b" :y2="H - m.b" />
      <line :x1="m.l" :x2="m.l" :y1="m.t" :y2="H - m.b" />
    </g>
    <path :d="lines.ub" class="curve ub" />
    <path :d="lines.pin" class="curve pin" />
    <path :d="lines.sky" class="curve sky" />
    <g class="cross">
      <circle :cx="cross.x" :cy="cross.y" r="5" />
      <text :x="cross.x + 10" :y="cross.y + 20">{{ crossText }}</text>
    </g>
    <g v-for="p in BV_PARTS" :key="p.name" class="ds">
      <rect :x="x(p.bv) - 4.5" :y="y(p.uf) - 4.5" width="9" height="9" />
      <line class="lead" :x1="x(p.bv)" :y1="y(p.uf) - 5" :x2="x(p.bv) + p.lx" :y2="y(p.uf) + p.ly + 4" />
      <text :x="x(p.bv) + p.lx" :y="y(p.uf) + p.ly" :text-anchor="p.anchor">{{ partText(p) }}</text>
    </g>
    <line class="now" :x1="op.x" :x2="op.x" :y1="m.t" :y2="H - m.b" />
    <circle v-if="!op.over" class="op sky" :cx="op.x" :cy="op.sky" r="5.5" />
    <circle class="op pin" :cx="op.x" :cy="op.pin" r="5.5" />
    <g class="legend-in" :transform="`translate(${m.l + 10}, ${m.t + 16})`">
      <line x1="0" x2="22" y1="0" y2="0" class="curve sky" /><text x="28" y="4">{{ tx(U.costs.keySkyBv) }}</text>
      <line x1="0" x2="22" y1="18" y2="18" class="curve ub" /><text x="28" y="22">{{ tx(U.costs.keyBar) }}</text>
      <line x1="0" x2="22" y1="36" y2="36" class="curve pin" /><text x="28" y="40">{{ tx(U.costs.keyPinBv) }}</text>
    </g>
  </svg>
</template>

<style scoped>
.axis line { stroke: var(--ink); stroke-width: 1.4; }
.curve { fill: none; stroke-width: 2.8; }
.curve.sky { stroke: var(--danger); }
.curve.ub { stroke: var(--danger); stroke-width: 1.4; stroke-dasharray: 3 4; }
.curve.pin { stroke: var(--field); }
.cross circle { fill: var(--surface); stroke: var(--ink); stroke-width: 2; }
.cross text { font-size: 11.5px; font-weight: 700; fill: var(--ink); }
.ds rect { fill: var(--surface); stroke: var(--danger); stroke-width: 2; }
.ds text { font-size: 10.5px; fill: var(--ink-soft); }
.ds .lead { stroke: var(--danger); stroke-width: 1; stroke-opacity: 0.6; }
.now { stroke: var(--accent); stroke-width: 1.4; stroke-dasharray: 3 3; }
.op { stroke: var(--line); stroke-width: 2; }
.op.sky { fill: var(--danger); }
.op.pin { fill: var(--field); }
.legend-in text { font-size: 11px; fill: var(--ink); }
</style>

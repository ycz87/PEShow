<script setup lang="ts">
// 1.6-4 代价 ①：漏电流随结温（对数纵轴）。示例肖特基（当前反向电压）与示例 PiN（1200 V，与 1.3 同一模型：耗尽层产生电流 × 倍增），
// 当前温度画竖线与工作点；手册的点：STPS60SM200C（200 V，表 4 最大值）、STBR3012（1200 V 最大值）
import { computed } from 'vue'
import { fillBi, tx } from '../app/settings'
import { sup } from '../engine/render/pin/common'
import { reverseSky } from '../engine/physics/schottky'
import { T_LEAK, leakCurves } from '../devices/power-diode/skyData'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'

const props = defineProps<{ urev: number; tC: number }>()

const W = 520
const H = 300
const m = { l: 52, r: 16, t: 18, b: 40 }
const LOG = [-9, -1]
const x = (t: number) => m.l + ((t - T_LEAK.min) / (T_LEAK.max - T_LEAK.min)) * (W - m.l - m.r)
const y = (a: number) => H - m.b - ((Math.log10(Math.max(a, 10 ** LOG[0])) - LOG[0]) / (LOG[1] - LOG[0])) * (H - m.t - m.b)
const TX = [25, 50, 75, 100, 125, 150]
const decades = Array.from({ length: LOG[1] - LOG[0] + 1 }, (_, i) => LOG[0] + i)

const curves = computed(() => {
  const pts = leakCurves(props.urev)
  const path = (k: 'sky' | 'pin') => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(' ')
  return { sky: path('sky'), pin: path('pin') }
})
const op = computed(() => ({ x: x(props.tC), y: y(reverseSky(props.urev, props.tC)) }))
/** 0 V：两个方向的热发射相抵，净漏电为零，对数轴上画不出，不画肖特基的曲线与工作点 */
const zero = computed(() => props.urev < 1)
/** 手册的点（A）：STPS60SM200C 200 V 最大 25 °C 0.05 mA、125 °C 13 mA；STBR3012 1200 V 最大 25 °C 2 µA、150 °C 100 µA */
const DS = [
  { t: 25, a: 0.05e-3, cls: 'sky' },
  { t: 125, a: 13e-3, cls: 'sky' },
  { t: 25, a: 2e-6, cls: 'pin' },
  { t: 150, a: 100e-6, cls: 'pin' },
]
const keySky = computed(() => tx(fillBi(U.costs.keySky, { u: props.urev.toFixed(0) })))
</script>

<template>
  <svg class="plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(U.costs.leakTitle)">
    <g class="grid">
      <line v-for="t in TX" :key="'gx' + t" :x1="x(t)" :x2="x(t)" :y1="m.t" :y2="H - m.b" />
      <line v-for="e in decades" :key="'gy' + e" :x1="m.l" :x2="W - m.r" :y1="y(10 ** e)" :y2="y(10 ** e)" />
    </g>
    <g class="ticks">
      <text v-for="t in TX" :key="'tx' + t" :x="x(t)" :y="H - m.b + 15" text-anchor="middle">{{ t }}</text>
      <text v-for="e in decades" :key="'ty' + e" :x="m.l - 6" :y="y(10 ** e) + 4" text-anchor="end">10{{ sup(e) }}</text>
      <text :x="W - m.r" :y="H - 6" text-anchor="end" class="axis-name">{{ tx(U.costs.leakX) }}</text>
      <text :x="m.l + 6" :y="m.t + 4" class="axis-name">{{ tx(U.costs.leakY) }}</text>
    </g>
    <g class="axis">
      <line :x1="m.l" :x2="W - m.r" :y1="H - m.b" :y2="H - m.b" />
      <line :x1="m.l" :x2="m.l" :y1="m.t" :y2="H - m.b" />
    </g>
    <path :d="curves.pin" class="curve pin" />
    <path v-if="!zero" :d="curves.sky" class="curve sky" />
    <text v-else class="zero" :x="(m.l + W - m.r) / 2" :y="m.t + 96" text-anchor="middle">{{ tx(U.costs.zeroPlot) }}</text>
    <g v-for="(p, k) in DS" :key="k" class="ds" :class="p.cls">
      <rect :x="x(p.t) - 4.5" :y="y(p.a) - 4.5" width="9" height="9" />
    </g>
    <line class="now" :x1="op.x" :x2="op.x" :y1="m.t" :y2="H - m.b" />
    <circle v-if="!zero" class="op" :cx="op.x" :cy="op.y" r="5.5" />
    <g class="legend-in" :transform="`translate(${m.l + 10}, ${m.t + 16})`">
      <line x1="0" x2="22" y1="0" y2="0" class="curve sky" /><text x="28" y="4">{{ keySky }}</text>
      <line x1="0" x2="22" y1="18" y2="18" class="curve pin" /><text x="28" y="22">{{ tx(U.costs.keyPin) }}</text>
      <rect x="6" y="31" width="9" height="9" class="ds-k sky" /><text x="28" y="40">{{ tx(U.costs.dsSky) }}</text>
      <rect x="6" y="49" width="9" height="9" class="ds-k pin" /><text x="28" y="58">{{ tx(U.costs.dsPin) }}</text>
    </g>
  </svg>
</template>

<style scoped>
.axis line { stroke: var(--ink); stroke-width: 1.4; }
.curve { fill: none; stroke-width: 2.8; }
.curve.sky { stroke: var(--danger); }
.curve.pin { stroke: var(--field); stroke-dasharray: 7 4; }
.ds rect,
.ds-k { fill: var(--surface); stroke-width: 2; }
.ds.sky rect,
.ds-k.sky { stroke: var(--danger); }
.ds.pin rect,
.ds-k.pin { stroke: var(--field); }
.now { stroke: var(--heat-out); stroke-width: 1.4; stroke-dasharray: 3 3; }
.op { fill: var(--danger); stroke: var(--line); stroke-width: 2; }
.legend-in text { font-size: 11px; fill: var(--ink); }
.zero { font-size: 13px; font-weight: 700; fill: var(--danger); }
</style>

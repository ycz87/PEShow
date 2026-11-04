<script setup lang="ts">
// 1.5 的折中曲线：横轴存储电荷 Q_F（对数），纵轴 30 A、25 °C 的端电压 U_F（模型，随寿命 τ 变化）；
// 当前寿命的工作点、示例 PiN 的位置，纵轴上标出 STBR3012、STTH3012 手册的最大压降
import { computed } from 'vue'
import { tx } from '../app/settings'
import { tradeoff } from '../devices/power-diode/fastData'
import { UI_FAST as U } from '../devices/power-diode/sections/uiFast'

const props = defineProps<{ op: { QF: number; U: number }; refPt: { QF: number; U: number } }>()

const W = 460
const H = 270
const m = { l: 46, r: 16, t: 16, b: 40 }
const Q0 = 1
const Q1 = 100
const U1 = 4
const X = (QF: number) => m.l + (Math.log10(QF * 1e6 / Q0) / Math.log10(Q1 / Q0)) * (W - m.l - m.r)
const Y = (u: number) => H - m.b - (Math.min(u, U1) / U1) * (H - m.t - m.b)
const pts = tradeoff()
const curve = pts
  .filter((p) => p.QF * 1e6 >= Q0 && p.QF * 1e6 <= Q1)
  .map((p, k) => `${k ? 'L' : 'M'}${X(p.QF).toFixed(1)} ${Y(p.U).toFixed(1)}`)
  .join('')
const xTicks = [1, 2, 5, 10, 20, 50, 100]
const yTicks = [0, 1, 2, 3, 4]
const DS = [
  { u: 1.3, label: U.stbr, cls: 'stbr' },
  { u: 2.25, label: U.stth, cls: 'stth' },
]
const opPt = computed(() => ({ x: X(props.op.QF), y: Y(props.op.U) }))
</script>

<template>
  <svg class="plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(U.trade)">
    <g class="grid">
      <line v-for="v in xTicks" :key="'gx' + v" :x1="X(v * 1e-6)" :x2="X(v * 1e-6)" :y1="m.t" :y2="H - m.b" />
      <line v-for="v in yTicks" :key="'gy' + v" :x1="m.l" :x2="W - m.r" :y1="Y(v)" :y2="Y(v)" />
    </g>
    <g v-for="d in DS" :key="d.cls" class="ds" :class="d.cls">
      <line :x1="m.l" :x2="W - m.r" :y1="Y(d.u)" :y2="Y(d.u)" />
      <text :x="W - m.r - 4" :y="Y(d.u) - 5" text-anchor="end">{{ tx(d.label) }}</text>
    </g>
    <g class="axis">
      <line :x1="m.l" :x2="W - m.r" :y1="H - m.b" :y2="H - m.b" />
      <line :x1="m.l" :x2="m.l" :y1="m.t" :y2="H - m.b" />
    </g>
    <g class="ticks">
      <text v-for="v in xTicks" :key="'tx' + v" :x="X(v * 1e-6)" :y="H - m.b + 15" text-anchor="middle">{{ v }}</text>
      <text v-for="v in yTicks" :key="'ty' + v" :x="m.l - 6" :y="Y(v) + 4" text-anchor="end">{{ v }}</text>
      <text :x="W - m.r" :y="H - 6" text-anchor="end" class="axis-name">{{ tx(U.tradeX) }}</text>
      <text :x="m.l + 6" :y="m.t + 4" class="axis-name">{{ tx(U.tradeY) }}</text>
    </g>
    <path :d="curve" class="curve" />
    <g class="ref" :transform="`translate(${X(refPt.QF)} ${Y(refPt.U)})`">
      <circle r="5" />
      <text x="8" y="16">{{ tx(U.ref) }}</text>
    </g>
    <g class="op" :transform="`translate(${opPt.x} ${opPt.y})`">
      <circle r="11" class="halo" />
      <circle r="6.5" class="dot" />
    </g>
  </svg>
</template>

<style scoped>
.axis line { stroke: var(--ink); stroke-width: 1.5; }
.curve { fill: none; stroke: var(--accent); stroke-width: 3; stroke-linejoin: round; }
.ds line { stroke-width: 1.4; stroke-dasharray: 6 4; }
.ds text { font-size: 11px; font-weight: 700; }
.ds.stbr line { stroke: var(--n-region); }
.ds.stbr text { fill: var(--n-region); }
.ds.stth line { stroke: var(--hole); }
.ds.stth text { fill: var(--hole); }
.ref circle { fill: none; stroke: var(--ink); stroke-width: 1.6; stroke-dasharray: 2 2; }
.ref text { font-size: 11px; fill: var(--ink-soft); }
</style>

<script setup lang="ts">
// 1.7-1 的电场图：两只 1200 V 理想设计（Si、4H-SiC）在同一反向电压下的耗尽层电场，同一纵轴（MV/cm）、
// 横轴与上面的漂移区逐点对齐（像素/µm 与舞台相同）。三角形的面积就是电压；虚线是各自的临界场强
import { computed } from 'vue'
import { fillBi, tx } from '../app/settings'
import { CMP, EC, fieldAt } from '../engine/physics/sic'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'

const props = defineProps<{
  urev: number
  /** 金属–N⁻ 界面在画布上的位置（像素）与每微米的像素数（与上面的舞台相同） */
  x0: number
  pxPerUm: number
  width: number
}>()

const H = 210
const TOP = 16
const BOT = 34
const E_MAX = 2.8e6
const X = (um: number) => props.x0 + um * props.pxPerUm
const Y = (E: number) => H - BOT - (Math.min(E, E_MAX) / E_MAX) * (H - TOP - BOT)
const W_SI = CMP.si.W * 1e4
const W_SIC = CMP.sic.W * 1e4

/** 电场曲线下的面积（闭合到横轴） */
function area(d: typeof CMP.si) {
  const w = d.depletion(props.urev) * 1e4
  const n = 40
  let p = `M${X(0).toFixed(1)} ${Y(0).toFixed(1)}`
  for (let k = 0; k <= n; k++) {
    const x = (w * k) / n
    p += ` L${X(x).toFixed(1)} ${Y(fieldAt(d, x * 1e-4, props.urev)).toFixed(1)}`
  }
  return `${p} L${X(w).toFixed(1)} ${Y(0).toFixed(1)} Z`
}
const paths = computed(() => ({ si: area(CMP.si), sic: area(CMP.sic) }))
const peaks = computed(() => ({ si: CMP.si.field(props.urev), sic: CMP.sic.field(props.urev) }))
/** 面积 = U_R + U_bi（各器件的 U_bi 不同：Si 约 0.44 V、SiC 约 1.02 V） */
const areaText = (d: typeof CMP.si) => tx(fillBi(U.field.area, { u: (props.urev + d.ubi()).toFixed(1) }))

const Y_TICKS = [0, 0.5, 1, 1.5, 2, 2.5]
const X_TICKS = [0, 20, 40, 60, 80]
</script>

<template>
  <svg class="efield" :viewBox="`0 0 ${width} ${H}`" :height="H" role="img" :aria-label="tx(U.field.title)">
    <g class="grid">
      <line v-for="e in Y_TICKS" :key="e" :x1="X(0)" :x2="X(W_SI)" :y1="Y(e * 1e6)" :y2="Y(e * 1e6)" />
    </g>
    <g class="ticks">
      <text v-for="e in Y_TICKS" :key="e" :x="X(0) - 6" :y="Y(e * 1e6) + 4" text-anchor="end">{{ e }}</text>
      <text v-for="x in X_TICKS" :key="x" :x="X(x)" :y="H - BOT + 14" text-anchor="middle">{{ x }}</text>
      <text class="wx sic" :x="X(W_SIC)" :y="H - BOT + 14" text-anchor="middle">{{ W_SIC.toFixed(1) }}</text>
      <text :x="X(W_SI)" :y="H - BOT + 14" text-anchor="middle">{{ W_SI.toFixed(0) }}</text>
    </g>
    <text class="axis" :x="X(0) - 6" :y="TOP - 4" text-anchor="end">{{ tx(U.field.y) }}</text>
    <text class="axis" :x="X(W_SI)" :y="H - 4" text-anchor="end">{{ tx(U.field.x) }}</text>
    <line class="frame" :x1="X(0)" :x2="X(0)" :y1="TOP" :y2="Y(0)" />
    <line class="frame" :x1="X(0)" :x2="X(W_SI)" :y1="Y(0)" :y2="Y(0)" />
    <line class="wall sic" :x1="X(W_SIC)" :x2="X(W_SIC)" :y1="Y(0)" :y2="Y(EC.sic) - 4" />
    <line class="wall" :x1="X(W_SI)" :x2="X(W_SI)" :y1="Y(0)" :y2="Y(EC.si) - 10" />

    <path class="tri si" :d="paths.si" />
    <path class="tri sic" :d="paths.sic" />

    <line class="ec si" :x1="X(0)" :x2="X(W_SI)" :y1="Y(EC.si)" :y2="Y(EC.si)" />
    <text class="ec-t si" :x="X(W_SI)" :y="Y(EC.si) - 5" text-anchor="end">{{ tx(U.field.ecSi) }}</text>
    <line class="ec sic" :x1="X(0)" :x2="X(W_SIC) + 30" :y1="Y(EC.sic)" :y2="Y(EC.sic)" />
    <text class="ec-t sic" :x="X(W_SIC) + 34" :y="Y(EC.sic) + 4">{{ tx(U.field.ecSic) }}</text>

    <g v-if="urev >= 50">
      <text class="pk sic" :x="X(W_SIC) + 34" :y="Math.max(Y(peaks.sic) + 4, Y(EC.sic) + 20)">
        SiC {{ (peaks.sic / 1e6).toFixed(2) }} · {{ areaText(CMP.sic) }}
      </text>
      <text class="pk si" :x="X(W_SI * 0.42)" :y="Y(peaks.si) - 8">
        Si {{ (peaks.si / 1e6).toFixed(2) }} · {{ areaText(CMP.si) }}
      </text>
    </g>
  </svg>
</template>

<style scoped>
.efield { display: block; width: 100%; overflow: visible; font-size: 11px; }
.efield text { fill: var(--ink-soft); }
.grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.frame { stroke: var(--ink); stroke-opacity: 0.45; }
.axis { font-weight: 700; fill: var(--ink) !important; }
.wall { stroke: var(--ink); stroke-opacity: 0.3; stroke-dasharray: 3 4; }
.tri.si { fill: color-mix(in srgb, var(--potential) 30%, transparent); stroke: var(--potential); stroke-width: 2; }
.tri.sic { fill: color-mix(in srgb, var(--accent) 30%, transparent); stroke: var(--accent); stroke-width: 2; }
.ec { stroke-width: 1.4; stroke-dasharray: 6 4; }
.ec.si { stroke: var(--potential); }
.ec.sic { stroke: var(--accent); }
.ec-t { font-size: 10.5px; }
.ec-t.si, .pk.si { fill: var(--potential) !important; }
.ec-t.sic, .pk.sic, .wx.sic { fill: var(--accent) !important; }
.pk { font-weight: 700; font-size: 11.5px; }
</style>

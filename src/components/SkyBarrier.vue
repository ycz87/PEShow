<script setup lang="ts">
// 1.6 粒子舞台下方的"电子要翻的坎"：N⁻ 里的电子要走到金属，得先爬上耗尽层里的一道坡（横轴与上面的器件逐点对齐）。
// 主线只画从 N⁻ 看的这一道坎：零偏高 U_bi，正偏被压低，反偏被抬高（反偏按指数饱和压缩着画，示意）；
// 正偏、反偏时用虚线留着零偏的坎作对比。
// 从金属看的坎 φ_B、金属的费米能级与导带底这些能带图的说法只在「深入一步」里讲
import { computed } from 'vue'
import { fillBi, tx } from '../app/settings'
import { builtInSky, forwardSky } from '../engine/physics/schottky'
import { SKY_SIM, type SkySimMode } from '../engine/physics/skySim'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'

const props = defineProps<{
  mode: SkySimMode
  urev: number
  current: number
  /** 结的形成进度 0→1 */
  formation: number
  /** 接触过程中（读数、坎、状态文字一致） */
  forming: boolean
  /** 耗尽层右端（舞台坐标） */
  dr: number
  /** 与画布共用的器件位置（像素） */
  x0: number
  w: number
  width: number
}>()

const H = 140
const TOP = 26
const BOT = 16
const { XM, XK } = SKY_SIM
const X = (x: number) => props.x0 + x * props.w
/** 纵轴：电子的能量，示意。N⁻ 中性区的电子在底线上；坎高 0.5 V 画成 50 像素 */
const Y0 = H - BOT - 8
const PX = 100
const yE = (e: number) => Y0 - e * PX

/** 从 N⁻ 看的坎高：真实值（V，读数用）与画出来的高度（反偏压缩着画） */
const step = computed(() => {
  const ubi = builtInSky()
  let real = ubi
  if (props.mode === 'forward') real = ubi - forwardSky(props.current).Ub
  if (props.mode === 'reverse') real = ubi + props.urev
  const drawn = props.mode === 'reverse' ? ubi + 0.45 * (1 - Math.exp(-props.urev / 60)) : real
  return { real: real * props.formation, drawn: drawn * props.formation }
})

/** 坎的折线：N⁻ 中性区在底线上，耗尽层里按抛物线（宽 dr）爬到高 h 的界面 */
function stepPath(h: number, dr: number) {
  const xm = X(XM)
  const xd = X(Math.max(XM + 0.002, dr))
  let d = `M${xm.toFixed(1)} ${yE(h).toFixed(1)}`
  const n = 24
  for (let k = 1; k <= n; k++) {
    const f = k / n
    d += ` L${(xm + (xd - xm) * f).toFixed(1)} ${yE(h * (1 - f) * (1 - f)).toFixed(1)}`
  }
  return `${d} L${X(1).toFixed(1)} ${yE(0).toFixed(1)}`
}
const path = computed(() => stepPath(step.value.drawn, props.dr))
/** 正偏、反偏时用虚线画出零偏的坎（高 U_bi，宽为零偏的势垒区）作对比 */
const ghost = computed(() => (props.mode === 'eq' || props.forming ? '' : stepPath(builtInSky(), XM + SKY_SIM.F0 * (XK - XM))))

/** 坎高标签：放在势垒区右边；靠近右边缘放不下时改为右对齐贴着画布右边（窄屏、高反压时） */
const labelPos = computed(() => {
  const x = X(Math.max(props.dr, XM)) + 14
  const room = props.width - x
  return room < label.value.length * 11 ? { x: props.width - 4, anchor: 'end' } : { x, anchor: 'start' }
})
const label = computed(() => {
  const t = props.mode === 'reverse' ? U.bar.fromNRev : props.mode === 'forward' ? U.bar.fromNFwd : U.bar.fromN
  return tx(fillBi(t, { u: step.value.real.toFixed(props.mode === 'reverse' ? 0 : 2) }))
})
</script>

<template>
  <svg class="barrier" :viewBox="`0 0 ${width} ${H}`" :height="H" role="img" :aria-label="tx(U.bar.title)">
    <g class="bounds">
      <line :x1="X(XM)" :x2="X(XM)" :y1="TOP - 6" :y2="H - BOT" />
      <line :x1="X(XK)" :x2="X(XK)" :y1="TOP - 6" :y2="H - BOT" />
    </g>
    <text class="axis" :x="x0" :y="TOP - 10">{{ tx(U.bar.title) }}</text>
    <text class="lbl" :x="(X(0) + X(XM)) / 2" :y="Y0 - 4" text-anchor="middle">{{ tx(U.bar.metal) }}</text>
    <line class="base" :x1="X(XM)" :x2="X(1)" :y1="yE(0)" :y2="yE(0)" />
    <path v-if="ghost" class="ghost" :d="ghost" />
    <path class="step" :d="path" />
    <g v-if="step.drawn > 0.02" class="h">
      <line :x1="X(XM) + 10" :x2="X(XM) + 10" :y1="yE(0)" :y2="yE(step.drawn)" />
      <text :x="labelPos.x" :text-anchor="labelPos.anchor" :y="(yE(0) + yE(step.drawn)) / 2 + 4">{{ label }}</text>
    </g>
    <text v-if="ghost" class="ghost-t" :x="X(XM) + 14" :y="yE(builtInSky()) - 6">{{ tx(U.bar.zero) }}</text>
    <text v-if="forming" class="lbl" :x="(X(XM) + X(XK)) / 2" :y="TOP + 6" text-anchor="middle">{{ tx(U.bar.forming) }}</text>
  </svg>
</template>

<style scoped>
.barrier {
  display: block;
  width: 100%;
  overflow: visible;
  font-size: 11px;
}
.barrier text { fill: var(--ink-soft); }
.bounds line { stroke: var(--ink); stroke-opacity: 0.3; stroke-dasharray: 3 4; }
.axis { font-weight: 700; fill: var(--ink) !important; }
.base { stroke: var(--ink); stroke-opacity: 0.2; }
.ghost { fill: none; stroke: var(--ink-soft); stroke-width: 1.4; stroke-dasharray: 5 4; }
.ghost-t { font-size: 10.5px; }
.step { fill: none; stroke: var(--electron); stroke-width: 2.6; stroke-linejoin: round; }
.lbl { font-weight: 700; }
.h line { stroke: var(--field); stroke-width: 2; }
.h text { font-weight: 700; font-size: 11.5px; fill: var(--field) !important; }
</style>

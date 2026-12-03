<script setup lang="ts">
// 2.1 粒子舞台画布上的标注（与画布同坐标）：三个区的名称、集电结耗尽层、E / B / C 电极、两个电池的名称与三个计数器。
// 外电路的画法见 engine/render/bjtCircuit.ts；样式见 styles/stage.css（.region、.term、.counter）
import { computed } from 'vue'
import Bi from './Bi.vue'
import { BJT_SIM } from '../engine/physics/bjtSim'
import type { StageLayout } from '../engine/render/layout'
import { UI_BJT as U } from '../devices/power-bjt/sections/ui'

const props = defineProps<{
  L: StageLayout
  /** 基区右端、集电结耗尽层右端（仿真坐标） */
  xb: number
  xd: number
  flow: { e: number; b: number; c: number }
}>()

const m = computed(() => {
  const l = props.L
  const X = (x: number) => l.devX0 + x * l.devW
  const devBot = l.devY0 + l.devH
  const bx = (X(BJT_SIM.XE) + X(props.xb)) / 2
  const ax = l.devX0 - 7.5
  return {
    labelY: l.devY0 - 10,
    eX: X(BJT_SIM.XE / 2),
    bX: bx,
    cX: X((props.xd + 1) / 2),
    dX: X((props.xb + props.xd) / 2),
    showD: (props.xd - props.xb) * l.devW > 60,
    termE: { left: `${l.devX0 - 22}px`, top: `${l.devY0 + l.devH / 2 + 8}px` },
    termC: { left: `${l.devX0 + l.devW + 22}px`, top: `${l.devY0 + l.devH / 2 + 8}px` },
    termB: { left: `${bx + 16}px`, top: `${devBot + 26}px` },
    uce: { left: `${l.devX0 + l.devW * 0.62}px`, top: `${l.wireY - 14}px` },
    ube: { left: `${(ax + bx) / 2}px`, top: `${devBot + l.padB * 0.62 + 40}px` },
    cntE: { left: `${ax + 12}px`, top: `${l.wireY + 6}px` },
    cntC: { left: `${l.devX0 + l.devW - 4}px`, top: `${l.wireY + 6}px` },
    cntB: { left: `${bx + 14}px`, top: `${devBot + l.padB * 0.62 + 6}px` },
  }
})
</script>

<template>
  <span class="region n" :style="{ left: `${m.eX}px`, top: `${m.labelY}px` }"><Bi :t="U.regions.e" /></span>
  <span class="region p" :style="{ left: `${m.bX}px`, top: `${m.labelY}px` }"><Bi :t="U.regions.b" /></span>
  <span class="region n light" :style="{ left: `${m.cX}px`, top: `${m.labelY}px` }"><Bi :t="U.regions.c" /></span>
  <span v-if="m.showD" class="region scr" :style="{ left: `${m.dX}px`, top: `${m.labelY}px` }"><Bi :t="U.regions.depl" /></span>
  <span class="term" :style="m.termE">E</span>
  <span class="term" :style="m.termC">C</span>
  <span class="term" :style="m.termB">B</span>
  <span class="term bat" :style="m.uce">U<sub>CE</sub></span>
  <span class="term bat" :style="m.ube">U<sub>BE</sub></span>
  <span class="counter" :style="m.cntE"><Bi :t="U.counters.e" /> <b>{{ Math.max(0, flow.e) }}</b></span>
  <span class="counter k" :style="m.cntC"><Bi :t="U.counters.c" /> <b>{{ Math.max(0, flow.c) }}</b></span>
  <span class="counter h" :style="m.cntB"><Bi :t="U.counters.b" /> <b>{{ Math.max(0, flow.b) }}</b></span>
</template>

<style>
.stage .overlay > .term.bat { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); }
.stage .overlay > .counter.h b { color: var(--hole); }
</style>

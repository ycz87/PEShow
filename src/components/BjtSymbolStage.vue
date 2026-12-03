<script setup lang="ts">
// 2.2-1 符号与三个区：左边是可点的 NPN 符号，右边是功率 BJT 的四层结构条（发射区在左，与 2.1 舞台方向一致，
// 宽度按示意比例）。点 B、C、E，结构条上对应的区亮起，下方给出说明；N⁻ 层在符号里画不出，用括号单独标出。
// 最下面并排 NPN 与 PNP 的符号
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import BjtSymbol from './BjtSymbol.vue'
import { tx } from '../app/settings'
import { UI_SYM as U, type Term } from '../devices/power-bjt/sections/uiIntro'

const pick = ref<Term>('B')
/** 结构条：各层在条上的起止（0…1，示意比例）与所属电极 */
const LAYERS = [
  { id: 'e', x0: 0, x1: 0.13, term: 'E' as Term, cls: 'n heavy' },
  { id: 'b', x0: 0.13, x1: 0.25, term: 'B' as Term, cls: 'p' },
  { id: 'nm', x0: 0.25, x1: 0.8, term: 'C' as Term, cls: 'n light' },
  { id: 'np', x0: 0.8, x1: 1, term: 'C' as Term, cls: 'n heavy' },
]
const X0 = 40
const W = 560
const Y0 = 120
const H = 70
const X = (f: number) => X0 + f * W
const info = computed(() => U.terms[pick.value])
</script>

<template>
  <section class="stage panel">
    <div class="sym-grid">
      <div class="sym-col">
        <BjtSymbol pick :hl="pick" @pick="pick = $event" />
        <p class="hint"><Bi :t="U.clickHint" /></p>
      </div>
      <svg class="strip" viewBox="0 0 640 250" role="img" :aria-label="tx(U.stripLabel)">
        <!-- 电极引线：E 在左端，B 在基区上方，C 在右端（背面） -->
        <path :d="`M${X(0)} ${Y0 + H / 2} H${X(0) - 26} V40`" class="lead" :class="{ on: pick === 'E' }" />
        <path :d="`M${X(0.19)} ${Y0} V40`" class="lead" :class="{ on: pick === 'B' }" />
        <path :d="`M${X(1)} ${Y0 + H / 2} H${X(1) + 26} V40`" class="lead" :class="{ on: pick === 'C' }" />
        <text :x="X(0) - 26" y="30" text-anchor="middle" class="term" :class="{ on: pick === 'E' }" @click="pick = 'E'">E</text>
        <text :x="X(0.19)" y="30" text-anchor="middle" class="term" :class="{ on: pick === 'B' }" @click="pick = 'B'">B</text>
        <text :x="X(1) + 26" y="30" text-anchor="middle" class="term" :class="{ on: pick === 'C' }" @click="pick = 'C'">C</text>
        <rect v-for="l in LAYERS" :key="l.id" :x="X(l.x0)" :y="Y0" :width="(l.x1 - l.x0) * W" :height="H" class="layer" :class="[l.cls, { on: pick === l.term }]" />
        <text v-for="l in LAYERS" :key="'t' + l.id" :x="X((l.x0 + l.x1) / 2)" :y="Y0 + H / 2 + 6" text-anchor="middle" class="lname">{{ tx(U.layers[l.id as keyof typeof U.layers]) }}</text>
        <!-- 符号里画不出的 N⁻ -->
        <path :d="`M${X(0.25)} ${Y0 + H + 10} v8 H${X(0.8)} v-8`" class="brace" />
        <text :x="X(0.525)" :y="Y0 + H + 36" text-anchor="middle" class="brace-t">{{ tx(U.hidden) }}</text>
        <!-- 电子流（导通时）：从发射区流向集电区 -->
        <path :d="`M${X(0.05)} ${Y0 - 14} H${X(0.95)}`" class="eflow" />
        <path :d="`M${X(0.95)} ${Y0 - 19} l10 5 l-10 5 Z`" class="eflow-h" />
        <text :x="X(0.5)" :y="Y0 - 22" text-anchor="middle" class="sub">{{ tx(U.eFlow) }}</text>
      </svg>
    </div>

    <div class="pst-note info">
      <b><Bi :t="info.name" /></b>
      <Bi :t="info.text" />
    </div>

    <div class="pair">
      <figure class="pair-item">
        <BjtSymbol />
        <figcaption><b>NPN</b> <Bi :t="U.npn" /></figcaption>
      </figure>
      <figure class="pair-item">
        <BjtSymbol pnp />
        <figcaption><b>PNP</b> <Bi :t="U.pnp" /></figcaption>
      </figure>
      <p class="pst-note name"><Bi :t="U.name" /></p>
    </div>
  </section>
</template>

<style scoped>
.sym-grid { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 16px; align-items: center; }
@media (max-width: 760px) { .sym-grid { grid-template-columns: minmax(0, 1fr); } }
.sym-col { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.hint { margin: 0; font-size: 0.78rem; color: var(--ink-soft); text-align: center; }
.strip { width: 100%; height: auto; overflow: visible; }
.lead { fill: none; stroke: var(--ink-soft); stroke-width: 2.6; }
.lead.on { stroke: var(--accent); stroke-width: 4; }
.term { font-family: var(--font-display); font-weight: 800; font-size: 20px; fill: var(--ink); cursor: pointer; }
.term.on { fill: var(--accent); }
.layer { stroke: var(--line); stroke-width: 1.5; transition: opacity 0.2s; opacity: 0.55; }
.layer.on { opacity: 1; stroke-width: 3; stroke: var(--accent); }
.layer.n { fill: color-mix(in srgb, var(--n-region) 45%, transparent); }
.layer.n.heavy { fill: color-mix(in srgb, var(--n-region) 85%, transparent); }
.layer.n.light { fill: color-mix(in srgb, var(--n-region) 18%, transparent); }
.layer.p { fill: color-mix(in srgb, var(--p-region) 60%, transparent); }
.lname { font-family: var(--font-display); font-weight: 700; font-size: 14px; fill: var(--ink); pointer-events: none; }
.brace { fill: none; stroke: var(--accent); stroke-width: 2; }
.brace-t { font-size: 12.5px; font-weight: 700; fill: var(--accent); }
.eflow { stroke: var(--electron); stroke-width: 2.5; stroke-dasharray: 6 5; }
.eflow-h { fill: var(--electron); }
.sub { font-size: 11.5px; fill: var(--ink-soft); }
.info b { margin-right: 0.5em; color: var(--accent); }
.pair { display: grid; grid-template-columns: 140px 140px minmax(0, 1fr); gap: 14px; align-items: center; }
@media (max-width: 760px) { .pair { grid-template-columns: 1fr 1fr; } .pair .name { grid-column: 1 / -1; } }
.pair-item { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pair-item :deep(.bjt-symbol) { max-width: 110px; }
.pair-item figcaption { font-size: 0.78rem; color: var(--ink-soft); text-align: center; }
</style>

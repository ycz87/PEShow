<script setup lang="ts">
// 1.8-5 选类型：频率 × 电压（双对数）上四类二极管的大致范围，点一个区域看原因与例子；下方是选型原则
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import { tx } from '../app/settings'
import { UI_DS, ZONES } from '../devices/power-diode/sections/uiDs'
import { UI } from '../devices/power-diode/sections/ui'

const C = UI_DS.choose
const pick = ref('fast')
const cur = computed(() => ZONES.find((z) => z.key === pick.value)!)

const W = 560
const H = 340
const m = { l: 56, r: 14, t: 14, b: 42 }
const F = [1, 6.3] // log10(Hz)：10 Hz – 2 MHz
const U = [1, 4] // log10(V)：10 V – 10 kV
const x = (f: number) => m.l + ((Math.log10(f) - F[0]) / (F[1] - F[0])) * (W - m.l - m.r)
const y = (u: number) => H - m.b - ((Math.log10(u) - U[0]) / (U[1] - U[0])) * (H - m.t - m.b)
const FT = [
  { v: 10, t: '10 Hz' },
  { v: 100, t: '100 Hz' },
  { v: 1e3, t: '1 kHz' },
  { v: 1e4, t: '10 kHz' },
  { v: 1e5, t: '100 kHz' },
  { v: 1e6, t: '1 MHz' },
]
const UT = [
  { v: 10, t: '10 V' },
  { v: 100, t: '100 V' },
  { v: 1e3, t: '1 kV' },
  { v: 1e4, t: '10 kV' },
]
const rect = (z: (typeof ZONES)[number]) => ({ x: x(z.f[0]), y: y(z.u[1]), w: x(z.f[1]) - x(z.f[0]), h: y(z.u[0]) - y(z.u[1]) })
</script>

<template>
  <section class="stage panel ds-choose">
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="C.title" /></h3>
        <svg class="map" :viewBox="`0 0 ${W} ${H}`" role="group" :aria-label="tx(C.title)">
          <g class="grid">
            <line v-for="t in FT" :key="`x${t.v}`" :x1="x(t.v)" :x2="x(t.v)" :y1="m.t" :y2="H - m.b" />
            <line v-for="t in UT" :key="`y${t.v}`" :x1="m.l" :x2="W - m.r" :y1="y(t.v)" :y2="y(t.v)" />
          </g>
          <g class="ticks">
            <text v-for="t in FT" :key="`tx${t.v}`" :x="x(t.v)" :y="H - m.b + 15" text-anchor="middle">{{ t.t }}</text>
            <text v-for="t in UT" :key="`ty${t.v}`" :x="m.l - 6" :y="y(t.v) + 4" text-anchor="end">{{ t.t }}</text>
          </g>
          <text class="axis" :x="W - m.r" :y="H - 6" text-anchor="end">{{ tx(C.x) }}</text>
          <text class="axis" :x="m.l" :y="m.t - 2">{{ tx(C.y) }}</text>
          <g
            v-for="z in ZONES"
            :key="z.key"
            class="zone"
            :class="[z.key, { on: pick === z.key }]"
            role="button"
            tabindex="0"
            :aria-pressed="pick === z.key"
            :aria-label="tx(z.name)"
            @click="pick = z.key"
            @keydown.enter.space.prevent.stop="pick = z.key"
          >
            <rect :x="rect(z).x" :y="rect(z).y" :width="rect(z).w" :height="rect(z).h" rx="14" />
            <text :x="rect(z).x + rect(z).w / 2" :y="rect(z).y + (z.key === 'sic' ? rect(z).h / 2 + 4 : 18)" text-anchor="middle">{{ tx(z.name) }}</text>
          </g>
        </svg>
        <p class="hint"><Bi :t="C.pick" /></p>
      </figure>
      <div class="pst-side">
        <div class="card" :class="cur.key">
          <b class="card-t"><Bi :t="cur.name" /></b>
          <Rich :t="cur.why" />
          <p class="ex"><Bi :t="C.ex" />{{ cur.ex }}</p>
        </div>
      </div>
    </div>
    <h3 class="part"><Bi :t="C.rules" /></h3>
    <table class="tt">
      <thead>
        <tr><th v-for="(h, k) in C.ruleHead" :key="k"><Bi :t="h" /></th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, k) in C.ruleRows" :key="k"><th><Bi :t="r.k" /></th><td><Bi :t="r.v" /></td></tr>
      </tbody>
    </table>
    <p class="scaled"><Bi :t="UI.scaled.dsChoose" /></p>
  </section>
</template>

<style scoped>
.ds-choose { display: flex; flex-direction: column; gap: 10px; }
.part { margin: 4px 0 0; font-size: 1rem; color: var(--accent); }
.map { display: block; width: 100%; height: auto; font-size: 11.5px; }
.map .ticks text { fill: var(--ink-soft); }
.map .axis { font-weight: 700; fill: var(--ink); }
.map .grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.zone { cursor: pointer; outline: none; }
.zone rect { fill-opacity: 0.22; stroke-width: 2; }
.zone text { font-weight: 700; font-size: 12px; fill: var(--ink); pointer-events: none; }
.zone:hover rect,
.zone:focus-visible rect { fill-opacity: 0.38; }
.zone.on rect { fill-opacity: 0.45; stroke-width: 3.5; }
.zone:focus-visible rect { stroke: var(--ink); stroke-dasharray: 5 3; stroke-width: 3; }
.zone.rect rect { fill: var(--ink-soft); stroke: var(--ink-soft); }
.zone.fast rect { fill: var(--hole); stroke: var(--hole); }
.zone.sky rect { fill: var(--accent); stroke: var(--accent); }
.zone.sic rect { fill: var(--n-region); stroke: var(--n-region); }
.card { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border-radius: 12px; font-size: 0.86rem; border-left: 5px solid var(--ink-soft); background: color-mix(in srgb, var(--ink) 5%, transparent); }
.card.fast { border-color: var(--hole); }
.card.sky { border-color: var(--accent); }
.card.sic { border-color: var(--n-region); }
.card-t { font-family: var(--font-display); font-size: 1.05rem; }
.ex { margin: 0; font-size: 0.8rem; color: var(--ink-soft); }
.hint { margin: 2px 0 0; font-size: 0.78rem; color: var(--ink-soft); }
.tt { border-collapse: collapse; font-size: 0.84rem; width: 100%; }
.tt th,
.tt td { padding: 5px 10px 5px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt tbody th { white-space: nowrap; }
</style>

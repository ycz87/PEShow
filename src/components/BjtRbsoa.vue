<script setup lang="ts">
// 2.5-3 关断轨迹与反偏安全工作区：MJE13007 手册图 7 的三条边界（U_BE(off) = 0、−2、−5 V，线性坐标），
// 选负载（电阻 / 感性 / 感性 + RC 缓冲）看关断轨迹；感性负载可拖动关断前的电流与钳位电压。轨迹越界时标红
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { toPath } from '../app/chartAxis'
import { RBSOA, rbsoaCheck, trajectory, type LoadKind, type Vbeoff } from '../devices/power-bjt/soaData'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.rb
const LOADS: LoadKind[] = ['res', 'ind', 'snub']
const VBES: Vbeoff[] = [0, 2, 5]
const load = ref<LoadKind>('ind')
const vbe = ref<Vbeoff>(5)
const i0 = ref(5)
const uc = ref(400)

const W = 560
const H = 330
const m = { l: 44, r: 16, t: 14, b: 34 }
const X = (u: number) => m.l + (u / 800) * (W - m.l - m.r)
const Y = (i: number) => H - m.b - (i / 10) * (H - m.t - m.b)
const XT = [0, 100, 200, 300, 400, 500, 600, 700, 800]
const YT = [0, 2, 4, 6, 8, 10]
const bounds = VBES.map((v) => ({ v, d: toPath(RBSOA[v], X, Y) }))
const traj = computed(() => trajectory(load.value, i0.value, uc.value))
const path = computed(() => toPath(traj.value, X, Y))
const chk = computed(() => rbsoaCheck(traj.value, vbe.value))
const ok = computed(() => chk.value.turnOff && chk.value.block)
const note = computed(() => (load.value === 'res' ? U.resNote : load.value === 'ind' ? U.indNote : U.snubNote))
</script>

<template>
  <section class="stage panel">
    <p class="scaled"><Bi :t="US.ref" /></p>
    <div class="seg" role="group" :aria-label="tx(U.title)">
      <button v-for="l in LOADS" :key="l" :aria-pressed="load === l" @click="load = l"><Bi :t="U.loads[l]" /></button>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.title" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.title)">
          <g class="grid">
            <line v-for="u in XT" :key="'gx' + u" :x1="X(u)" :x2="X(u)" :y1="m.t" :y2="H - m.b" />
            <line v-for="i in YT" :key="'gy' + i" :x1="m.l" :x2="W - m.r" :y1="Y(i)" :y2="Y(i)" />
          </g>
          <g class="ticks">
            <text v-for="u in XT" :key="'tx' + u" :x="X(u)" :y="H - m.b + 16" text-anchor="middle">{{ u }}</text>
            <text v-for="i in YT" :key="'ty' + i" :x="m.l - 6" :y="Y(i) + 4" text-anchor="end">{{ i }}</text>
            <text :x="W - m.r" :y="H - 3" text-anchor="end" class="axis-name">U_CE（V）</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">I_C（A）</text>
          </g>
          <path v-for="b in bounds" :key="b.v" :d="b.d" class="bound" :class="{ on: vbe === b.v }" />
          <text :x="X(505)" :y="Y(0.3)" class="bl" :class="{ on: vbe === 0 }">0 V</text>
          <text :x="X(705)" :y="Y(0.6)" class="bl" :class="{ on: vbe === 2 }">−2 V</text>
          <text :x="X(705)" :y="Y(2.4)" class="bl" :class="{ on: vbe === 5 }">−5 V</text>
          <path :d="path" class="traj" :class="{ bad: !ok }" />
          <circle :cx="X(traj[0][0])" :cy="Y(traj[0][1])" r="5" class="start" />
          <text :x="X(traj[0][0]) + 8" :y="Y(traj[0][1]) - 8" class="bl">{{ tx(U.onPt) }}</text>
        </svg>
      </figure>
      <div class="pst-side">
        <div class="seg" role="group" :aria-label="tx(U.vbe)">
          <span class="seg-name"><Bi :t="U.vbe" /></span>
          <button v-for="v in VBES" :key="v" :aria-pressed="vbe === v" @click="vbe = v"><Bi :t="U.vbeVal[v]" /></button>
        </div>
        <template v-if="load !== 'res'">
          <label class="bias fwd">
            <span class="bias-name"><Bi :t="U.ic" /></span>
            <input v-model.number="i0" type="range" min="1" max="8" step="0.5" />
            <output class="bias-val">{{ i0.toFixed(1) }}<small> A</small></output>
          </label>
          <label class="bias rev">
            <span class="bias-name"><Bi :t="U.uc" /></span>
            <input v-model.number="uc" type="range" min="200" max="700" step="10" />
            <output class="bias-val">{{ uc }}<small> V</small></output>
          </label>
        </template>
        <p class="pst-state" :class="chk.turnOff ? '' : 'danger'"><Bi :t="chk.turnOff ? U.ok : U.bad" /></p>
        <p class="pst-state" :class="chk.block ? '' : 'danger'"><Bi :t="chk.block ? U.blockOk[vbe === 0 ? 'ces' : 'cev'] : U.blockBad" /></p>
        <p class="pst-note"><Bi :t="note" /></p>
      </div>
    </div>
    <p class="pst-note"><Bi :t="U.vbeNote" /></p>
    <p class="scaled"><Bi :t="U.cond" /></p>
  </section>
</template>

<style scoped>
.seg { align-self: flex-start; align-items: center; flex-wrap: wrap; }
.seg-name { font-weight: 700; font-size: 0.85rem; margin-right: 6px; }
.bound { fill: none; stroke: var(--ink-soft); stroke-width: 1.6; stroke-dasharray: 6 4; }
.bound.on { stroke: var(--accent); stroke-width: 3.2; stroke-dasharray: none; }
.bl { font-size: 11px; font-weight: 700; fill: var(--ink-soft); }
.bl.on { fill: var(--accent); }
.traj { fill: none; stroke: var(--electron); stroke-width: 3.2; stroke-linejoin: round; }
.traj.bad { stroke: var(--danger); }
.start { fill: var(--electron); stroke: var(--line); stroke-width: 1.5; }
</style>

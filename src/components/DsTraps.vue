<script setup lang="ts">
// 1.8-2 读手册的三个要点：三张标签卡
//  ① 典型值 ≠ 最大值（典型–最大的条形对比）
//  ② 看测试条件（首页的数与实际工况的数）
//  ③ 表格与曲线对不上（表 4 的点画在图 5、图 7 的读数上）
import { ref, useId } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import DsRefNote from './DsRefNote.vue'
import TestTabs from './TestTabs.vue'
import { tx } from '../app/settings'
import { IRM_FIG5, QRR_FIG7 } from '../devices/power-diode/dsData'
import { UI_DS, type TrapKey } from '../devices/power-diode/sections/uiDs'
import { UI } from '../devices/power-diode/sections/ui'

const T = UI_DS.traps
const tab = ref<TrapKey>('max')
const TABS = (['max', 'cond', 'mismatch'] as const).map((key) => ({ key, ...T.tabs[key] }))
const PANEL = `ds-traps-${useId()}`

/** 典型值占最大值的比例，条形长度用 */
const frac = (r: { typ: number; max: number }) => r.typ / r.max
const times = (r: { typ: number; max: number }) => {
  const k = r.max / r.typ
  return k >= 3 ? `×${k.toFixed(0)}` : `+${((k - 1) * 100).toFixed(0)} %`
}

/** 两张小图：表 4 的点（标 60 A）画在曲线读数上 */
const W = 300
const H = 190
const m = { l: 40, r: 12, t: 24, b: 32 }
const X_MAX = 65
const x = (i: number) => m.l + (i / X_MAX) * (W - m.l - m.r)
const PLOTS = [
  {
    key: 'q',
    title: T.misQ,
    yMax: 7,
    ticks: [0, 2, 4, 6],
    unit: 'µC',
    pts: QRR_FIG7.map((p) => ({ i: p.i, v: p.q * 1e6 })),
    table: 5.7,
  },
  {
    key: 'i',
    title: T.misI,
    yMax: 35,
    ticks: [0, 10, 20, 30],
    unit: 'A',
    pts: IRM_FIG5.map((p) => ({ i: p.i, v: p.a })),
    table: 25,
  },
].map((p) => {
  const y = (v: number) => H - m.b - (v / p.yMax) * (H - m.t - m.b)
  const path = p.pts.map((q, k) => `${k ? 'L' : 'M'}${x(q.i).toFixed(1)} ${y(q.v).toFixed(1)}`).join(' ')
  return { ...p, y, path }
})
</script>

<template>
  <section class="stage panel ds-traps">
    <DsRefNote />
    <TestTabs v-model="tab" :tabs="TABS" :label="T.label" :fresh="T.fresh" :panel="PANEL" />

    <div :id="PANEL" role="tabpanel" class="tab-panel" tabindex="0" :aria-labelledby="`${PANEL}-tab-${tab}`">
      <template v-if="tab === 'max'">
        <h3 class="panel-title"><Bi :t="T.maxTitle" /></h3>
        <div class="tm">
          <div v-for="(r, k) in T.maxRows" :key="k" class="tm-row">
            <span class="tm-name"><Bi :t="r.name" /></span>
            <div class="tm-col">
              <div class="tm-bar">
                <i class="tm-max" />
                <i class="tm-typ" :style="{ width: `${(frac(r) * 100).toFixed(1)}%` }" />
              </div>
              <div class="tm-vals">
                <span class="tm-v typ">typ {{ r.typ }} {{ r.unit }}</span>
                <span class="tm-v max">max {{ r.max }} {{ r.unit }}</span>
              </div>
            </div>
            <b class="tm-k">{{ times(r) }}</b>
          </div>
        </div>
        <div class="pst-note"><Rich :t="T.maxNote" /></div>
      </template>

      <template v-else-if="tab === 'cond'">
        <h3 class="panel-title"><Bi :t="T.condTitle" /></h3>
        <div class="cd">
          <div v-for="(r, k) in T.condRows" :key="k" class="cd-row">
            <span class="cd-name"><Bi :t="r.name" /></span>
            <div class="cd-card front">
              <small><Bi :t="T.front" /></small>
              <b>{{ r.front }}</b>
              <span><Bi :t="r.frontCond" /></span>
            </div>
            <span class="cd-arrow">→</span>
            <div class="cd-card real">
              <small><Bi :t="T.inTable" /></small>
              <b>{{ r.real }}</b>
              <span><Bi :t="r.realCond" /></span>
            </div>
          </div>
        </div>
        <div class="pst-note"><Rich :t="T.condNote" /></div>
      </template>

      <template v-else>
        <h3 class="panel-title"><Bi :t="T.misTitle" /></h3>
        <div class="mis">
          <figure v-for="p in PLOTS" :key="p.key" class="chart sp">
            <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(p.title)">
              <text class="ttl" :x="m.l" :y="12">{{ tx(p.title) }}</text>
              <g class="grid">
                <line v-for="v in p.ticks" :key="`g${v}`" :x1="m.l" :x2="W - m.r" :y1="p.y(v)" :y2="p.y(v)" />
                <line v-for="i in [0, 15, 30, 45, 60]" :key="`gx${i}`" :x1="x(i)" :x2="x(i)" :y1="m.t" :y2="H - m.b" />
              </g>
              <g class="ticks">
                <text v-for="v in p.ticks" :key="`t${v}`" :x="m.l - 5" :y="p.y(v) + 4" text-anchor="end">{{ v }}</text>
                <text v-for="i in [0, 15, 30, 45, 60]" :key="`tx${i}`" :x="x(i)" :y="H - m.b + 14" text-anchor="middle">{{ i }}</text>
                <text class="axis" :x="W - m.r" :y="H - 4" text-anchor="end">{{ tx(T.misX) }}</text>
                <text class="axis" :x="m.l - 5" :y="m.t - 6" text-anchor="end">{{ p.unit }}</text>
              </g>
              <path class="curve" :d="p.path" />
              <circle v-for="q in p.pts" :key="q.i" class="pt" :cx="x(q.i)" :cy="p.y(q.v)" r="3.5" />
              <line class="link" :x1="x(30)" :x2="x(60)" :y1="p.y(p.table)" :y2="p.y(p.table)" />
              <g class="tbl" :transform="`translate(${x(60)} ${p.y(p.table)})`">
                <path d="M-6 -6 L6 6 M-6 6 L6 -6" />
                <text x="-10" y="-9" text-anchor="end">{{ tx(T.misTable) }} {{ p.table }} {{ p.unit }}</text>
              </g>
            </svg>
          </figure>
        </div>
        <ul class="legend">
          <li><i class="lg-dot c" /><Bi :t="T.misCurve" /></li>
          <li><i class="lg-x">✕</i><Bi :t="T.misTable" /></li>
        </ul>
        <div class="pst-note"><Rich :t="T.misNote" /></div>
      </template>
    </div>
    <p class="scaled"><Bi :t="UI.scaled.dsTraps" /></p>
  </section>
</template>

<style scoped>
.ds-traps { display: flex; flex-direction: column; gap: 10px; }
.tab-panel { display: flex; flex-direction: column; gap: 10px; }
.tab-panel .panel-title { margin: 0; }
.tm { display: flex; flex-direction: column; gap: 14px; padding: 6px 0; }
.tm-row { display: grid; grid-template-columns: minmax(150px, 15em) minmax(0, 1fr) 4.5em; align-items: center; gap: 12px; font-size: 0.86rem; }
.tm-bar { position: relative; height: 18px; }
.tm-bar i { position: absolute; left: 0; top: 0; height: 18px; border-radius: 9px; }
.tm-max { width: 100%; background: color-mix(in srgb, var(--danger) 25%, transparent); border: 1.5px solid var(--danger); box-sizing: border-box; }
.tm-typ { background: var(--n-region); opacity: 0.85; }
.tm-vals { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 10px; margin-top: 2px; }
.tm-v { font-size: 0.72rem; white-space: nowrap; color: var(--ink-soft); }
.tm-v.typ { color: var(--n-region); font-weight: 700; }
.tm-v.max { color: var(--danger); font-weight: 700; }
.tm-k { font-family: var(--font-display); color: var(--danger); font-size: 1.05rem; }
.cd { display: flex; flex-direction: column; gap: 10px; }
.cd-row { display: grid; grid-template-columns: minmax(110px, 10em) minmax(0, 1fr) auto minmax(0, 1fr); align-items: stretch; gap: 10px; font-size: 0.84rem; }
.cd-name { align-self: center; font-weight: 700; }
.cd-card { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; border-radius: 10px; }
.cd-card small { color: var(--ink-soft); font-size: 0.72rem; }
.cd-card b { font-family: var(--font-display); font-size: 1.35rem; font-variant-numeric: tabular-nums; }
.cd-card.front { background: color-mix(in srgb, var(--accent) 14%, transparent); }
.cd-card.real { background: color-mix(in srgb, var(--danger) 14%, transparent); }
.cd-arrow { align-self: center; font-size: 1.4rem; color: var(--ink-soft); }
.mis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.mis svg { display: block; width: 100%; height: auto; font-size: 11px; }
.mis text { fill: var(--ink-soft); }
.mis .ttl { font-weight: 700; fill: var(--ink); }
.mis .axis { font-weight: 700; fill: var(--ink); }
.mis .grid line { stroke: var(--ink); stroke-opacity: 0.08; }
.curve { fill: none; stroke: var(--n-region); stroke-width: 2.4; }
.pt { fill: var(--n-region); }
.link { stroke: var(--danger); stroke-dasharray: 4 3; stroke-width: 1.4; }
.tbl path { stroke: var(--danger); stroke-width: 2.6; }
.tbl text { fill: var(--danger) !important; font-weight: 700; }
.legend { list-style: none; margin: 0; padding: 0; display: flex; gap: 16px; font-size: 0.78rem; color: var(--ink-soft); }
.legend li { display: inline-flex; align-items: center; gap: 5px; }
.lg-dot.c { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--n-region); }
.lg-x { font-style: normal; color: var(--danger); font-weight: 800; }
@media (max-width: 700px) {
  .tm-row { grid-template-columns: minmax(0, 1fr) 4em; }
  .tm-name { grid-column: 1 / -1; }
  .cd-row { grid-template-columns: minmax(0, 1fr); }
  .cd-arrow { transform: rotate(90deg); justify-self: center; }
  .mis { grid-template-columns: minmax(0, 1fr); }
}
</style>

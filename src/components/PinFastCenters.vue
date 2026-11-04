<script setup lang="ts">
// 1.5-2 怎样缩短寿命：接着第 0 章的教室比喻，入门版。
// 左：没有折叠椅时，过道里的同学（电子）要慢慢找空座位（空穴）才能坐回去；
// 右：过道里加了折叠椅（复合中心），同学先坐上折叠椅，再从折叠椅坐回空座位，两步都很近，回得快。
// 拖动"折叠椅多少"，过道里同学平均能逛多久（寿命）跟着变短。能带图与公式放在"深入一步"
import { computed, onBeforeUnmount, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import { tx } from '../app/settings'
import { METHODS, UI_FAST } from '../devices/power-diode/sections/uiFast'
import { UI } from '../devices/power-diode/sections/ui'

const C = UI_FAST.center
/** 折叠椅档位：0 = 没有；1…4 越来越多。寿命按 τ ∝ 1/N_t 取（示意），第 2 档对应示例 PiN 的 0.2 µs */
const LEVELS = [0, 1, 2, 3, 4]
const TAU_US = [20, 1, 0.2, 0.05, 0.01]
const level = ref(2)
const tauText = computed(() => {
  const t = TAU_US[level.value]
  return t >= 1 ? `${t} µs` : `${Math.round(t * 1000)} ns`
})
const tauNote = computed(() => C.tauNotes[level.value])

// ── 教室图（示意）：上排座位（价带，坐满的同学，留几个空座位 = 空穴）、中间过道、下排座位
const W = 520
const H = 260
const SEAT_Y = [40, 220]
const AISLE_Y = 130
const seats = Array.from({ length: 12 }, (_, k) => 40 + k * 40)
/** 空座位（空穴）：下排第 3、8、11 个 */
const EMPTY = [2, 7, 10]
/** 折叠椅：在过道里，个数随档位 */
const chairs = computed(() => {
  const n = [0, 2, 4, 7, 11][level.value]
  return Array.from({ length: n }, (_, k) => 50 + ((k + 0.5) * 420) / n)
})

// ── 动画：一个同学（电子）在过道里走。没有折叠椅时到处乱逛很久才坐回空座位；有折叠椅时走到最近的椅子坐下，再坐回空座位
const t = ref(0)
let raf = 0
let last = 0
const loop = (now: number) => {
  if (last) t.value += (now - last) / 1000
  last = now
  raf = requestAnimationFrame(loop)
}
raf = requestAnimationFrame(loop)
onBeforeUnmount(() => cancelAnimationFrame(raf))

/** 一次"逛—坐下"的周期（s）：寿命越短越快（示意） */
const period = computed(() => [9, 6, 4, 3, 2.4][level.value])
const walker = computed(() => {
  const p = (t.value % period.value) / period.value
  const target = seats[EMPTY[1]]
  const start = 60
  if (!chairs.value.length) {
    // 没有折叠椅：在过道里来回乱逛，最后才坐进空座位
    if (p < 0.85) return { x: start + 380 * (0.5 - 0.5 * Math.cos(p * 3 * Math.PI)), y: AISLE_Y + 14 * Math.sin(p * 17), stage: 0 }
    const q = (p - 0.85) / 0.15
    return { x: target, y: AISLE_Y + (SEAT_Y[1] - AISLE_Y) * q, stage: 2 }
  }
  // 有折叠椅：走到离空座位最近的那把椅子，坐一下，再坐回空座位
  const chair = chairs.value.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a))
  if (p < 0.4) return { x: start + (chair - start) * (p / 0.4), y: AISLE_Y, stage: 0 }
  if (p < 0.65) return { x: chair, y: AISLE_Y, stage: 1 }
  if (p < 0.85) {
    const q = (p - 0.65) / 0.2
    return { x: chair + (target - chair) * q, y: AISLE_Y + (SEAT_Y[1] - AISLE_Y) * q, stage: 2 }
  }
  return { x: target, y: SEAT_Y[1], stage: 3 }
})
const stageText = computed(() => C.stages[walker.value.stage])
</script>

<template>
  <section class="stage panel">
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="C.title" /></h3>
        <svg class="plot" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(C.title)">
          <!-- 上排座位：坐满（价带里的电子，只画一排示意） -->
          <g v-for="(x, k) in seats" :key="'u' + k" class="seat">
            <rect :x="x - 14" :y="SEAT_Y[0] - 12" width="28" height="24" rx="5" />
            <circle :cx="x" :cy="SEAT_Y[0]" r="7" class="kid" />
          </g>
          <!-- 过道 -->
          <rect x="20" :y="AISLE_Y - 34" :width="W - 40" height="68" rx="10" class="aisle" />
          <text x="30" :y="AISLE_Y - 40" class="lbl">{{ tx(C.aisle) }}</text>
          <!-- 折叠椅（复合中心） -->
          <g v-for="(x, k) in chairs" :key="'c' + k" class="chair" :transform="`translate(${x} ${AISLE_Y})`">
            <path d="M-9 -6 H9 M-7 -6 L-9 10 M7 -6 L9 10 M-8 3 H8" />
          </g>
          <!-- 下排座位：有几个空座位（空穴） -->
          <g v-for="(x, k) in seats" :key="'d' + k" class="seat">
            <rect :x="x - 14" :y="SEAT_Y[1] - 12" width="28" height="24" rx="5" :class="{ empty: EMPTY.includes(k) }" />
            <circle v-if="!EMPTY.includes(k)" :cx="x" :cy="SEAT_Y[1]" r="7" class="kid" />
          </g>
          <text :x="seats[EMPTY[0]]" :y="SEAT_Y[1] + 30" text-anchor="middle" class="lbl hole-t">{{ tx(C.emptySeat) }}</text>
          <!-- 正在走的那位同学（自由电子） -->
          <circle :cx="walker.x" :cy="walker.y" r="9" class="walker" :class="{ seated: walker.stage === 3 }" />
          <text :x="walker.x" :y="walker.y - 14" text-anchor="middle" class="lbl walker-t">{{ tx(C.walker) }}</text>
        </svg>
        <p class="pst-state"><Bi :t="stageText" /></p>
        <label class="bias rev">
          <span class="bias-name"><Bi :t="C.chairs" /></span>
          <input v-model.number="level" type="range" :min="LEVELS[0]" :max="LEVELS[LEVELS.length - 1]" step="1" />
          <output class="bias-val">{{ tauText }}</output>
        </label>
        <p class="tau-note"><Bi :t="tauNote" /></p>
      </figure>
      <div class="pst-side">
        <div class="pst-note"><Rich :t="C.plain" /></div>
        <div class="pst-note"><Rich :t="C.tradeoff" /></div>
      </div>
    </div>

    <h3 class="panel-title"><Bi :t="C.methods" /></h3>
    <div class="pst-note"><Rich :t="C.methodsIntro" /></div>
    <div class="mt-scroll">
      <table class="mt">
        <thead>
          <tr><th v-for="(h, k) in C.head" :key="k"><Bi :t="h" /></th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, k) in METHODS" :key="k">
            <th><Bi :t="r.name" /></th>
            <td><Rich :t="r.dist" /></td>
            <td><Rich :t="r.leak" /></td>
            <td><Rich :t="r.other" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="scaled"><Bi :t="UI.scaled.fastCenters" /></p>
  </section>
</template>

<style scoped>
.seat rect { fill: color-mix(in srgb, var(--ink) 8%, transparent); stroke: color-mix(in srgb, var(--ink) 30%, transparent); stroke-width: 1.2; }
.seat rect.empty { fill: none; stroke: var(--hole); stroke-width: 2.4; stroke-dasharray: 4 3; }
.kid { fill: color-mix(in srgb, var(--electron) 55%, var(--surface)); }
.aisle { fill: color-mix(in srgb, var(--accent) 7%, transparent); stroke: color-mix(in srgb, var(--accent) 35%, transparent); stroke-dasharray: 6 4; }
.chair path { fill: none; stroke: var(--accent); stroke-width: 2.6; stroke-linecap: round; }
.walker { fill: var(--electron); stroke: var(--line); stroke-width: 2; }
.walker.seated { fill: color-mix(in srgb, var(--electron) 55%, var(--surface)); }
.lbl { font-size: 12px; font-weight: 700; fill: var(--ink-soft); }
.hole-t { fill: var(--hole); }
.walker-t { fill: var(--electron); }
.tau-note { margin: 0; font-size: 0.82rem; color: var(--ink-soft); }
.mt-scroll { overflow-x: auto; }
.mt { border-collapse: collapse; font-size: 0.84rem; width: 100%; min-width: 640px; }
.mt th,
.mt td { padding: 5px 10px 5px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.mt thead th { border-top: 0; color: var(--ink-soft); }
.mt tbody th { white-space: nowrap; }
</style>

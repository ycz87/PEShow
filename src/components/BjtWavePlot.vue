<script setup lang="ts">
// 2.4 的开关波形：自上而下 i_B、i_C、u_CE 三个通道，共用时间轴（µs）。时间窗 [t0, t1]；
// cursor 不为 null 时只画到游标、并画游标线；spans 在 i_C 通道上方标时间段（如 t_d、t_r）；
// base 是对照用的另一组波形（虚线，如默认驱动）；cur 选电流通道画器件集电极电流 i_C 还是负载电流 i_L。
// 波形在窗口结束前就算完了（已到稳态）的，按最后一帧补到窗口末尾
import { computed } from 'vue'
import type { SwFrame } from '../engine/physics/bjtSwitch'

export interface WaveSpan { t1: number; t2: number; label: string; row: number }

const props = withDefaults(
  defineProps<{
    frames: SwFrame[]
    t0: number
    t1: number
    cursor?: number | null
    /** 时间轴标注的起点（显示为 0 的时刻，默认 t0） */
    origin?: number
    spans?: WaveSpan[]
    /** 10 %、90 % 参考线的基准电流 */
    ics?: number | null
    base?: SwFrame[] | null
    uMax?: number
    iMax?: number
    ibMax?: number
    cur?: 'ic' | 'iL'
  }>(),
  { cursor: null, origin: undefined, spans: () => [], ics: null, base: null, uMax: 140, iMax: 6, ibMax: 2.2, cur: 'ic' },
)

const W = 440
const H = 330
const m = { l: 44, r: 12, t: 20, b: 26 }
const GAP = 12
const hB = 56
const hI = 110
const hU = H - m.t - m.b - hB - hI - 2 * GAP
const yB0 = m.t
const yI0 = yB0 + hB + GAP
const yU0 = yI0 + hI + GAP

const X = (t: number) => m.l + ((t - props.t0) / (props.t1 - props.t0)) * (W - m.l - m.r)
const YB = (i: number) => yB0 + hB / 2 - (Math.max(-props.ibMax, Math.min(props.ibMax, i)) / props.ibMax) * (hB / 2)
const YI = (i: number) => yI0 + hI - (Math.max(-0.2, Math.min(props.iMax, i)) / props.iMax) * hI
const YU = (u: number) => yU0 + hU - (Math.max(0, Math.min(props.uMax, u)) / props.uMax) * hU

const org = computed(() => props.origin ?? props.t0)
const ticks = computed(() => {
  const span = (props.t1 - props.t0) * 1e6
  const step = span > 2 ? 0.5 : span > 1 ? 0.25 : 0.2
  const list: number[] = []
  const first = Math.ceil(((props.t0 - org.value) * 1e6) / step) * step
  for (let v = first; v <= ((props.t1 - org.value) * 1e6) + 1e-9; v += step) list.push(+v.toFixed(2))
  return list
})

function path(F: SwFrame[], Y: (v: number) => number, get: (f: SwFrame) => number, until: number) {
  let d = ''
  for (const f of F) {
    if (f.t < props.t0 - 1e-12 || f.t > until) continue
    d += `${d ? 'L' : 'M'}${X(f.t).toFixed(1)} ${Y(get(f)).toFixed(1)}`
  }
  const last = F[F.length - 1]
  if (d && last.t < until) d += `L${X(until).toFixed(1)} ${Y(get(last)).toFixed(1)}`
  return d
}
const iOf = (f: SwFrame) => (props.cur === 'iL' ? f.iL : f.Ic)
const until = computed(() => (props.cursor === null ? props.t1 : Math.min(props.t1, props.cursor)))
const p = computed(() => ({
  b: path(props.frames, YB, (f) => f.ib, until.value),
  i: path(props.frames, YI, iOf, until.value),
  u: path(props.frames, YU, (f) => f.Uce, until.value),
}))
const r = computed(() =>
  props.base ? { b: path(props.base, YB, (f) => f.ib, props.t1), i: path(props.base, YI, iOf, props.t1), u: path(props.base, YU, (f) => f.Uce, props.t1) } : null,
)
const inWin = computed(() => props.cursor !== null && props.cursor >= props.t0 && props.cursor <= props.t1)
const reached = (t: number) => props.cursor === null || props.cursor >= t
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" class="plot wave" role="img" aria-label="i_B, i_C, u_CE">
    <g class="grid">
      <line v-for="v in ticks" :key="'g' + v" :x1="X(org + v * 1e-6)" :x2="X(org + v * 1e-6)" :y1="m.t" :y2="H - m.b" />
    </g>
    <!-- 零线 -->
    <line :x1="m.l" :x2="W - m.r" :y1="YB(0)" :y2="YB(0)" class="zero" />
    <line :x1="m.l" :x2="W - m.r" :y1="YI(0)" :y2="YI(0)" class="zero" />
    <line :x1="m.l" :x2="W - m.r" :y1="YU(0)" :y2="YU(0)" class="zero" />
    <g class="ticks">
      <text :x="m.l - 6" :y="YB(1) + 4" text-anchor="end">+1</text>
      <text :x="m.l - 6" :y="YB(-1) + 4" text-anchor="end">−1</text>
      <text v-for="i in [0, iMax / 2, iMax]" :key="'ti' + i" :x="m.l - 6" :y="YI(i) + 4" text-anchor="end">{{ i }}</text>
      <text v-for="u in [0, uMax / 2]" :key="'tu' + u" :x="m.l - 6" :y="YU(u) + 4" text-anchor="end">{{ u }}</text>
      <text v-for="v in ticks" :key="'tx' + v" :x="X(org + v * 1e-6)" :y="H - m.b + 15" text-anchor="middle">{{ v }}</text>
      <text :x="W - m.r" :y="H - 2" text-anchor="end" class="axis-name">t（µs）</text>
      <text :x="m.l + 4" :y="yB0 + 9" class="ch b">i_B（A）</text>
      <text :x="m.l + 4" :y="yI0 + 9" class="ch i">{{ cur === 'iL' ? 'i_L' : 'i_C' }}（A）</text>
      <text :x="m.l + 4" :y="yU0 + 9" class="ch u">u_CE（V）</text>
    </g>
    <template v-if="ics">
      <line v-for="f in [0.1, 0.9]" :key="'r' + f" :x1="m.l" :x2="W - m.r" :y1="YI(f * ics)" :y2="YI(f * ics)" class="lvl" />
      <text :x="W - m.r - 2" :y="YI(0.9 * ics) - 3" text-anchor="end" class="lvl-t">90 %</text>
      <text :x="W - m.r - 2" :y="YI(0.1 * ics) - 3" text-anchor="end" class="lvl-t">10 %</text>
    </template>
    <g v-if="r" class="ref">
      <path :d="r.b" /><path :d="r.i" /><path :d="r.u" />
    </g>
    <path :d="p.b" class="w b" />
    <path :d="p.i" class="w i" />
    <path :d="p.u" class="w u" />
    <g v-for="(s, k) in spans" :key="'s' + k" class="span" :class="{ off: !reached(s.t2) }">
      <line :x1="X(s.t1)" :x2="X(s.t2)" :y1="yI0 + 6 + s.row * 15" :y2="yI0 + 6 + s.row * 15" />
      <line :x1="X(s.t1)" :x2="X(s.t1)" :y1="yI0 + 2 + s.row * 15" :y2="yI0 + 10 + s.row * 15" />
      <line :x1="X(s.t2)" :x2="X(s.t2)" :y1="yI0 + 2 + s.row * 15" :y2="yI0 + 10 + s.row * 15" />
      <text :x="(X(s.t1) + X(s.t2)) / 2" :y="yI0 + 3 + s.row * 15" text-anchor="middle">{{ s.label }}</text>
    </g>
    <line v-if="inWin" :x1="X(cursor!)" :x2="X(cursor!)" :y1="m.t" :y2="H - m.b" class="cursor" />
  </svg>
</template>

<style scoped>
.wave .zero { stroke: var(--ink); stroke-opacity: 0.3; stroke-width: 1; }
.w { fill: none; stroke-width: 2.6; stroke-linejoin: round; }
.w.b, .ch.b { stroke: var(--hole); fill: var(--hole); }
.w.i, .ch.i { stroke: var(--electron); fill: var(--electron); }
.w.u, .ch.u { stroke: var(--potential); fill: var(--potential); }
.w.b, .w.i, .w.u { fill: none; }
.ch { font-size: 10.5px; font-weight: 700; stroke: none; }
.ref path { fill: none; stroke: var(--ink-soft); stroke-width: 1.5; stroke-dasharray: 5 4; }
.lvl { stroke: var(--accent); stroke-width: 1; stroke-dasharray: 3 4; opacity: 0.7; }
.lvl-t { font-size: 9.5px; fill: var(--accent); }
.span line { stroke: var(--accent); stroke-width: 1.6; }
.span text { font-size: 10.5px; font-weight: 700; fill: var(--accent); }
.span.off { opacity: 0; }
.cursor { stroke: var(--accent); stroke-width: 1.6; }
</style>

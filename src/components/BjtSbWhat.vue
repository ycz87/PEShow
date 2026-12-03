<script setup lang="ts">
// 2.5-1 二次击穿是什么：图示仪上看到的 I_C–U_CE 曲线（示意，没有刻度）。
// 选一个 I_B，"扫描"让工作点沿输出特性走：先是放大区，电流小的曲线接着进入雪崩（一次击穿），
// 碰到二次击穿临界线时电流收缩成细丝、电压骤降，跳到低压大电流状态。右边是芯片俯视（示意）。
// 曲线是归一化的示意函数（u = U_CE/U_CEO，i 为相对电流），不对应具体器件
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { toPath } from '../app/chartAxis'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.what
type IbKey = 'big' | 'mid' | 'small' | 'zero'
const IB_KEYS: IbKey[] = ['zero', 'small', 'mid', 'big']
/** 各 I_B 的放大区电流（相对值）；I_B = 0 时只有漏电流 */
const I0: Record<IbKey, number> = { big: 0.62, mid: 0.38, small: 0.18, zero: 0.02 }

/** 输出特性（示意）：U_CE 很低时是饱和区（电流从零升起），然后是近乎水平的放大区，接近 U_CEO（u = 1）时雪崩倍增使电流陡增 */
const flat = (u: number, i0: number) => i0 * (1 - Math.exp(-u / 0.02)) * (1 + 0.04 * u)
const curve = (u: number, i0: number) => flat(u, i0) / (1 - u ** 7)
/** 二次击穿临界线（示意）：电流越大，触发电压越低 */
const locus = (u: number) => 0.25 * u ** -1.5
/** 输出特性与临界线的交点（前者随 u 增、后者随 u 减，二分） */
function trigger(i0: number) {
  let lo = 0.2
  let hi = 0.99999
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2
    if (curve(m, i0) > locus(m)) hi = m
    else lo = m
  }
  const u = (lo + hi) / 2
  return { u, i: curve(u, i0) }
}
/** 击穿后的低压大电流支路（示意）：电压只剩 U_CEO 的百分之几 */
const lowU = (i: number) => 0.05 + ((i - 0.2) / 0.92) * 0.05

// ── 坐标 ──
const VW = 600
const VH = 330
const X0 = 50
const X1 = 420
const Y0 = 290
const Y1 = 20
const UMAX = 1.15
const IMAX = 1.15
const X = (u: number) => X0 + (u / UMAX) * (X1 - X0)
const Y = (i: number) => Y0 - (i / IMAX) * (Y0 - Y1)

function curvePts(i0: number, uEnd = 0.99995) {
  const pts: [number, number][] = []
  for (let k = 0; k <= 200; k++) {
    const u = (uEnd * k) / 200
    const i = curve(u, i0)
    if (i > 1.1) break
    pts.push([u, i])
  }
  return pts
}
const allCurves = IB_KEYS.map((k) => ({ k, d: toPath(curvePts(I0[k]), X, Y) }))
const locusPath = toPath(
  Array.from({ length: 60 }, (_, k) => 0.37 + (k / 59) * (1.1 - 0.37)).map((u) => [u, locus(u)] as [number, number]),
  X,
  Y,
)
const lowPath = toPath([[lowU(0.2), 0.2], [lowU(1.12), 1.12]], X, Y)

// ── 选择与动画 ──
const ib = ref<IbKey>('small')
const tr = computed(() => trigger(I0[ib.value]))
const after = computed(() => {
  const i = tr.value.i + 0.5 * (tr.value.u - 0.08)
  return { u: lowU(i), i }
})
const selPath = computed(() => toPath(curvePts(I0[ib.value], tr.value.u), X, Y))
/** 扫描从放大区开始（跳过 U_CE 很低的饱和区） */
const U_START = 0.1
const SWEEP = 2.6
const JUMP = 0.35
const t = ref(0)
const playing = ref(false)
let raf = 0
let last = 0
function frame(now: number) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  t.value = Math.min(SWEEP + JUMP, t.value + dt)
  if (t.value >= SWEEP + JUMP) {
    playing.value = false
    return
  }
  raf = requestAnimationFrame(frame)
}
function play() {
  cancelAnimationFrame(raf)
  t.value = 0
  last = 0
  playing.value = true
  raf = requestAnimationFrame(frame)
}
function togglePlay() {
  if (playing.value) {
    cancelAnimationFrame(raf)
    playing.value = false
  } else if (t.value >= SWEEP + JUMP) play()
  else {
    last = 0
    playing.value = true
    raf = requestAnimationFrame(frame)
  }
}
watch(ib, play)
play()
onBeforeUnmount(() => cancelAnimationFrame(raf))
defineExpose({ togglePlay })

const dot = computed(() => {
  const { u: us, i: is } = tr.value
  if (t.value <= SWEEP) {
    const u = U_START + (t.value / SWEEP) * (us - U_START)
    return { u, i: curve(u, I0[ib.value]) }
  }
  const f = Math.min(1, (t.value - SWEEP) / JUMP)
  return { u: us + (after.value.u - us) * f, i: is + (after.value.i - is) * f }
})
const broken = computed(() => t.value > SWEEP)
/** 工作点是否已进入雪崩：电流比放大区的值高出 12 % */
const aval = (u: number) => curve(u, I0[ib.value]) > 1.12 * flat(u, I0[ib.value])
const phase = computed(() => {
  if (!broken.value) return [aval(dot.value.u) ? U.phase.aval : ib.value === 'zero' ? U.phase.cutoff : U.phase.active]
  return aval(tr.value.u) ? [U.phase.sb] : [U.phase.sb, U.phase.sbHigh]
})
</script>

<template>
  <section class="stage panel">
    <div class="ctrl">
      <div class="seg" role="group" :aria-label="tx(U.ib)">
        <span class="seg-name"><Bi :t="U.ib" /></span>
        <button v-for="k in IB_KEYS" :key="k" :aria-pressed="ib === k" @click="ib = k"><Bi :t="U.ibs[k]" /></button>
      </div>
      <button class="btn primary" @click="play"><Bi :t="broken ? U.replay : U.play" /></button>
    </div>

    <figure class="chart sp">
      <h3 class="panel-title"><Bi :t="U.title" /></h3>
      <svg :viewBox="`0 0 ${VW} ${VH}`" class="plot what" role="img" :aria-label="tx(U.title)">
        <defs>
          <marker id="sbw-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" class="jump-h" /></marker>
          <radialGradient id="sbw-hot">
            <stop offset="0" stop-color="#fff" />
            <stop offset="0.35" stop-color="#ffd166" />
            <stop offset="1" stop-color="#ff3b30" stop-opacity="0" />
          </radialGradient>
        </defs>
        <!-- 坐标轴 -->
        <path :d="`M${X0} ${Y1 - 6} V${Y0} H${X1 + 10}`" class="axis" />
        <text :x="X1 + 14" :y="Y0 + 4" class="axis-name">U_CE</text>
        <text :x="X0 + 6" :y="Y1 + 4" class="axis-name">I_C</text>
        <line :x1="X(1)" :x2="X(1)" :y1="Y1" :y2="Y0" class="ceo" />
        <text :x="X(1)" :y="Y0 + 16" text-anchor="middle" class="tk">U_CEO</text>
        <!-- 曲线族、临界线、低压支路 -->
        <path v-for="c in allCurves" :key="c.k" :d="c.d" class="cv" :class="{ dim: c.k !== ib }" />
        <path :d="selPath" class="cv sel" />
        <path :d="locusPath" class="locus" />
        <text :x="X(0.42)" :y="Y(locus(0.42)) - 8" class="lab locus-t">{{ tx(U.locus) }}</text>
        <path :d="lowPath" class="low" />
        <text :x="X(lowU(1.05)) + 8" :y="Y(1.05)" class="lab">{{ tx(U.low) }}</text>
        <text :x="X(1) + 6" :y="Y(0.5)" class="lab aval">{{ tx(U.first) }}</text>
        <!-- 触发点与电压骤降 -->
        <g v-if="broken">
          <path :d="`M${X(tr.u)} ${Y(tr.i)} L${X(after.u) + 6} ${Y(after.i)}`" class="jump" marker-end="url(#sbw-arr)" />
          <text :x="(X(tr.u) + X(after.u)) / 2" :y="(Y(tr.i) + Y(after.i)) / 2 - 8" text-anchor="middle" class="lab jump-t">{{ tx(U.collapse) }}</text>
          <circle :cx="X(tr.u)" :cy="Y(tr.i)" r="6" class="trig" />
        </g>
        <circle :cx="X(dot.u)" :cy="Y(dot.i)" r="7" class="op" :class="{ bad: broken }" />

        <!-- 芯片俯视（示意） -->
        <text x="537" y="52" text-anchor="middle" class="lab head">{{ tx(U.chip) }}</text>
        <rect x="484" y="64" width="106" height="120" rx="6" class="die" />
        <rect v-for="k in 6" :key="k" :x="490 + (k - 1) * 16.5" y="74" width="12" height="100" rx="3" class="strip" :class="{ off: broken }" />
        <circle v-if="broken" cx="537" cy="132" r="16" fill="url(#sbw-hot)" class="spot" />
        <text x="537" y="204" text-anchor="middle" class="lab" :class="{ bad: broken }">{{ tx(broken ? U.chipAfter : U.chipBefore) }}</text>
      </svg>
    </figure>
    <p class="pst-state" :class="{ danger: broken }"><template v-for="(p, k) in phase" :key="k"><Bi :t="p" /> </template></p>

    <table class="cmp">
      <thead>
        <tr><th v-for="(h, k) in U.cmp.head" :key="k"><Bi :t="h" /></th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, k) in U.cmp.rows" :key="k">
          <th><Bi :t="r[0]" /></th>
          <td><Bi :t="r[1]" /></td>
          <td class="sb"><Bi :t="r[2]" /></td>
        </tr>
      </tbody>
    </table>
    <p class="pst-note"><Bi :t="U.name" /></p>
  </section>
</template>

<style scoped>
.ctrl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }
.seg { align-items: center; flex-wrap: wrap; }
.seg-name { font-weight: 700; font-size: 0.85rem; margin-right: 6px; }
.what { width: 100%; height: auto; }
.axis { fill: none; stroke: var(--ink); stroke-width: 1.5; }
.ceo { stroke: var(--ink-soft); stroke-dasharray: 4 4; }
.tk { font-size: 11px; fill: var(--ink-soft); }
.cv { fill: none; stroke: var(--electron); stroke-width: 1.6; opacity: 0.9; }
.cv.dim { opacity: 0.3; stroke-dasharray: 4 3; }
.cv.sel { stroke-width: 3.2; opacity: 1; stroke-dasharray: none; }
.locus { fill: none; stroke: var(--danger); stroke-width: 2; stroke-dasharray: 7 4; }
.low { stroke: var(--danger); stroke-width: 3; opacity: 0.6; }
.lab { font-size: 11.5px; fill: var(--ink-soft); }
.lab.head { font-weight: 700; fill: var(--ink); }
.lab.locus-t { fill: var(--danger); font-weight: 700; }
.lab.aval { fill: var(--electron); }
.lab.bad { fill: var(--danger); font-weight: 700; }
.jump { stroke: var(--danger); stroke-width: 2.2; stroke-dasharray: 5 3; }
.jump-h { fill: var(--danger); }
.jump-t { fill: var(--danger); font-weight: 700; }
.trig { fill: none; stroke: var(--danger); stroke-width: 2; }
.op { fill: var(--accent); stroke: var(--line); stroke-width: 2; }
.op.bad { fill: var(--danger); }
.die { fill: color-mix(in srgb, var(--n-region) 14%, var(--surface)); stroke: var(--line); stroke-width: 1.5; }
.strip { fill: color-mix(in srgb, var(--electron) 55%, var(--surface)); stroke: var(--line); stroke-width: 0.8; transition: fill 0.3s; }
.strip.off { fill: color-mix(in srgb, var(--electron) 10%, var(--surface)); }
.spot { animation: sbw-pulse 0.6s ease-in-out infinite alternate; }
@keyframes sbw-pulse { from { opacity: 0.75; } to { opacity: 1; } }
.cmp { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.cmp th, .cmp td { border: 1px solid color-mix(in srgb, var(--ink) 15%, transparent); padding: 6px 8px; text-align: left; vertical-align: top; }
.cmp thead th { background: color-mix(in srgb, var(--ink) 6%, transparent); }
.cmp tbody th { white-space: nowrap; }
.cmp td.sb { color: var(--danger); }
</style>

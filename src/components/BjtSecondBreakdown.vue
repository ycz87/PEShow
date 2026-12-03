<script setup lang="ts">
// 2.5-2 二次击穿为什么会发生：热正反馈（示意模型，见 soaData.ts 的 SB）。一排 9 条发射极分担固定的 40 W，
// 颜色是结温、柱高是分到的电流份额。拖动 U_CE（功率不变，电流随之变小）、切换镇流电阻，看中间那条会不会把电流抢走。
// 下排：正反馈回路（某一条多热 1 °C，绕一圈回来多热 G °C）与安全工作区小图（40 W 线、G = 1 的失稳边界、手册图 6）
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import Bi from './Bi.vue'
import { fillBi, tx } from '../app/settings'
import { logScale, logTicks, pow10Label, toPath } from '../app/chartAxis'
import { FIG6_DC, SB, sbInit, sbLimit, sbLoop, sbStep, type SbState } from '../devices/power-bjt/soaData'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.sb
const uce = ref(120)
const ballast = ref(true)
const playing = ref(true)
const st = shallowRef<SbState>(sbInit())
let raf = 0
let last = 0

function restart() {
  st.value = sbInit()
  playing.value = true
}
watch([uce, ballast], restart)

function frame(now: number) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  if (playing.value && dt > 0 && !st.value.failed) {
    const s = { ...st.value, T: [...st.value.T], I: [...st.value.I] }
    sbStep(s, uce.value, ballast.value, dt)
    st.value = s
  }
  raf = requestAnimationFrame(frame)
}
onMounted(() => (raf = requestAnimationFrame(frame)))
onBeforeUnmount(() => cancelAnimationFrame(raf))
defineExpose({ togglePlay: () => (playing.value = !playing.value) })

const Itot = computed(() => SB.P / uce.value)
const loop = computed(() => sbLoop(uce.value, ballast.value))
const hot = computed(() => {
  const T = st.value.T
  let k = 0
  for (let j = 1; j < T.length; j++) if (T[j] > T[k]) k = j
  const sum = st.value.I.reduce((a, b) => a + b, 0)
  return { k, T: T[k], share: sum > 0 ? st.value.I[k] / sum : 1 / SB.N }
})
const status = computed(() => {
  if (st.value.failed) return { t: U.failed, cls: 'danger' }
  if (loop.value.G > 1) return { t: U.growing, cls: 'warn' }
  return { t: U.stable, cls: '' }
})
const gainText = computed(() => [fillBi(U.gain, { g: loop.value.G.toFixed(2) }), loop.value.G > 1 ? U.gainHi : U.gainLo])
const brakeText = computed(() => (ballast.value ? fillBi(U.brake, { v: (loop.value.dropRE * 1000).toFixed(0) }) : U.brakeOff))

// ── 发射极条 ──
const W = 560
const H = 230
const BW = 44
const GAP = (W - 40 - SB.N * BW) / (SB.N - 1)
const bx = (k: number) => 20 + k * (BW + GAP)
const BASE = 200
const HMAX = 160
/** 温升 → 颜色：0 蓝、损坏线红 */
function heat(t: number) {
  const f = Math.max(0, Math.min(1, t / SB.Tfail))
  const h = 220 - 220 * f
  return `hsl(${h.toFixed(0)} 85% ${(52 + 8 * f).toFixed(0)}%)`
}

// ── 正反馈回路：四个框排成一圈（左上 → 右上 → 右下 → 左下 → 回到左上）──
const LW = 380
const LH = 210
const BOX = 170
const BH = 66
const POS = [[4, 4], [LW - BOX - 4, 4], [LW - BOX - 4, LH - BH - 4], [4, LH - BH - 4]]
const boxes = computed(() => {
  const l = loop.value
  return [
    { a: tx(U.loop.t1), b: 'ΔT = 1 °C', c: tx(U.loop.t2) },
    { a: tx(U.loop.i1), b: `ΔI = ${(l.dI * 1000).toFixed(2)} mA`, c: ballast.value ? 'I_k·2 mV/(U_T + I_k R_E)' : 'I_k·2 mV/U_T' },
    { a: tx(U.loop.p1), b: `U_CE·ΔI = ${l.dP.toFixed(2)} W`, c: `U_CE = ${uce.value} V` },
    { a: tx(U.loop.r1), b: `${l.G.toFixed(2)} °C`, c: `R_th = ${SB.Rv.toFixed(1)} K/W` },
  ]
})

// ── 安全工作区小图 ──
const SW = 300
const SH = 230
const sm = { l: 40, r: 10, t: 10, b: 32 }
const SX = logScale(10, 500, sm.l, SW - sm.r)
const SY = logScale(0.01, 20, SH - sm.b, sm.t)
const xt = logTicks(10, 500)
const yt = logTicks(0.01, 20)
const XT = [10, 50, 100, 500]
const us = Array.from({ length: 81 }, (_, k) => 10 * 50 ** (k / 80))
const p40 = toPath(us.map((u) => [u, SB.P / u]), SX, SY)
/** 失稳边界：镇流电阻在低压一侧把它推到无穷大，只画 I < 1000 A 的部分（再由裁剪框截到图内） */
const limPath = (b: boolean) => toPath(us.filter((u) => sbLimit(u, b) < 1000).map((u) => [u, sbLimit(u, b)]), SX, SY)
const limOn = limPath(true)
const limOff = limPath(false)
const fig6 = toPath(FIG6_DC, SX, SY)
</script>

<template>
  <section class="stage panel">
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.title" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.title)">
          <line x1="10" :x2="W - 10" :y1="BASE" :y2="BASE" class="base" />
          <line x1="10" :x2="W - 10" :y1="BASE - HMAX / SB.N" :y2="BASE - HMAX / SB.N" class="even" />
          <g v-for="(t, k) in st.T" :key="k">
            <rect :x="bx(k)" :y="BASE - Math.max(2, (st.I[k] / Itot) * HMAX)" :width="BW" :height="Math.max(2, (st.I[k] / Itot) * HMAX)" rx="6" :fill="heat(t)" class="bar" :class="{ hot: k === hot.k && hot.share > 0.2 }" />
            <text :x="bx(k) + BW / 2" :y="BASE + 18" text-anchor="middle" class="tl">{{ (25 + t).toFixed(0) }}°</text>
          </g>
          <text x="14" :y="BASE - HMAX / SB.N - 4" class="even-t">1/{{ SB.N }}</text>
        </svg>
        <p class="note"><Bi :t="U.power" /></p>
      </figure>
      <div class="pst-side">
        <label class="bias rev">
          <span class="bias-name"><Bi :t="U.uce" /></span>
          <input v-model.number="uce" type="range" min="20" max="400" step="10" />
          <output class="bias-val">{{ uce }}<small> V</small></output>
        </label>
        <div class="seg" role="group" :aria-label="tx(U.ballast)">
          <span class="seg-name"><Bi :t="U.ballast" /></span>
          <button :aria-pressed="ballast" @click="ballast = true"><Bi :t="U.on" /></button>
          <button :aria-pressed="!ballast" @click="ballast = false"><Bi :t="U.off" /></button>
        </div>
        <div class="btns">
          <button class="btn primary" @click="playing = !playing"><Bi :t="playing ? U.pause : U.play" /></button>
          <button class="btn" @click="restart"><Bi :t="U.restart" /></button>
        </div>
        <dl class="pst-ro">
          <dt><Bi :t="U.current" /></dt>
          <dd><b>{{ Itot.toFixed(2) }}</b> A</dd>
          <dt><Bi :t="U.hot" /></dt>
          <dd><b class="danger">{{ (25 + hot.T).toFixed(0) }}</b> °C</dd>
          <dt><Bi :t="U.share" /></dt>
          <dd><b>{{ (hot.share * 100).toFixed(0) }}</b> %</dd>
        </dl>
        <p class="pst-state" :class="status.cls"><Bi :t="status.t" /></p>
      </div>
    </div>

    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.loopTitle" /></h3>
        <svg :viewBox="`0 0 ${LW} ${LH}`" class="plot loop" role="img" :aria-label="tx(U.loopTitle)">
          <defs>
            <marker id="sb-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 Z" class="arr-h" /></marker>
          </defs>
          <g v-for="(b, k) in boxes" :key="k">
            <rect :x="POS[k][0]" :y="POS[k][1]" :width="BOX" :height="BH" rx="10" class="box" :class="{ last: k === 3, hi: k === 3 && loop.G > 1 }" />
            <text :x="POS[k][0] + BOX / 2" :y="POS[k][1] + 20" text-anchor="middle" class="ba">{{ b.a }}</text>
            <text :x="POS[k][0] + BOX / 2" :y="POS[k][1] + 40" text-anchor="middle" class="bb">{{ b.b }}</text>
            <text :x="POS[k][0] + BOX / 2" :y="POS[k][1] + 57" text-anchor="middle" class="bc">{{ b.c }}</text>
          </g>
          <path :d="`M${4 + BOX + 3} ${4 + BH / 2} H${LW - BOX - 7}`" class="arr" marker-end="url(#sb-arr)" />
          <path :d="`M${LW - 4 - BOX / 2} ${4 + BH + 3} V${LH - BH - 7}`" class="arr" marker-end="url(#sb-arr)" />
          <path :d="`M${LW - BOX - 7} ${LH - 4 - BH / 2} H${4 + BOX + 3}`" class="arr" marker-end="url(#sb-arr)" />
          <path :d="`M${4 + BOX / 2} ${LH - BH - 7} V${4 + BH + 3}`" class="arr ret" :class="{ hi: loop.G > 1 }" marker-end="url(#sb-arr)" />
          <text :x="LW / 2" :y="LH / 2 - 2" text-anchor="middle" class="gain" :class="{ hi: loop.G > 1 }">{{ tx(gainText[0]) }}</text>
          <text :x="LW / 2" :y="LH / 2 + 16" text-anchor="middle" class="gain2" :class="{ hi: loop.G > 1 }">{{ tx(gainText[1]) }}</text>
        </svg>
        <p class="note"><Bi :t="brakeText" /></p>
      </figure>
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.soaTitle" /></h3>
        <svg :viewBox="`0 0 ${SW} ${SH}`" class="plot" role="img" :aria-label="tx(U.soaTitle)">
          <defs>
            <clipPath id="sb-clip"><rect :x="sm.l" :y="sm.t" :width="SW - sm.l - sm.r" :height="SH - sm.t - sm.b" /></clipPath>
          </defs>
          <g class="grid">
            <line v-for="e in xt.majors" :key="'gx' + e" :x1="SX(10 ** e)" :x2="SX(10 ** e)" :y1="sm.t" :y2="SH - sm.b" />
            <line v-for="v in xt.minors" :key="'mx' + v" :x1="SX(v)" :x2="SX(v)" :y1="sm.t" :y2="SH - sm.b" class="minor" />
            <line v-for="e in yt.majors" :key="'gy' + e" :x1="sm.l" :x2="SW - sm.r" :y1="SY(10 ** e)" :y2="SY(10 ** e)" />
          </g>
          <g class="ticks">
            <text v-for="v in XT" :key="'tx' + v" :x="SX(v)" :y="SH - sm.b + 15" text-anchor="middle">{{ v }}</text>
            <text v-for="e in yt.majors" :key="'ty' + e" :x="sm.l - 5" :y="SY(10 ** e) + 4" text-anchor="end">{{ pow10Label(e) }}</text>
            <text :x="SW - sm.r" :y="SH - 3" text-anchor="end" class="axis-name">U_CE（V）</text>
            <text :x="sm.l + 4" :y="sm.t + 10" class="axis-name">I_C（A）</text>
          </g>
          <g clip-path="url(#sb-clip)">
            <path :d="fig6" class="fig6" />
            <path :d="p40" class="p40" />
            <path :d="limOff" class="lim off" :class="{ cur: !ballast }" />
            <path :d="limOn" class="lim" :class="{ cur: ballast }" />
            <circle :cx="SX(uce)" :cy="SY(Itot)" r="6" class="op" :class="{ bad: loop.G > 1 }" />
          </g>
        </svg>
        <ul class="keys chartkeys">
          <li><i class="sw lim" /><Bi :t="U.lim" /></li>
          <li><i class="sw lim off" /><Bi :t="U.limOff" /></li>
          <li><i class="sw p40" /><Bi :t="U.p40" /></li>
          <li><i class="sw fig6" /><Bi :t="U.fig6" /></li>
        </ul>
      </figure>
    </div>
    <p class="pst-note"><Bi :t="U.why" /></p>
  </section>
</template>

<style scoped>
.base { stroke: var(--ink); stroke-width: 1.5; }
.even { stroke: var(--ink-soft); stroke-width: 1; stroke-dasharray: 5 4; }
.even-t { font-size: 10px; fill: var(--ink-soft); }
.bar { stroke: var(--line); stroke-width: 1.2; transition: height 0.1s; }
.bar.hot { stroke: var(--danger); stroke-width: 3; }
.tl { font-size: 11px; fill: var(--ink-soft); font-variant-numeric: tabular-nums; }
.note { margin: 0; font-size: 0.78rem; color: var(--ink-soft); }
.seg { align-self: flex-start; align-items: center; flex-wrap: wrap; }
.seg-name { font-weight: 700; font-size: 0.85rem; margin-right: 6px; }
.btns { display: flex; gap: 8px; }
.loop .box { fill: color-mix(in srgb, var(--ink) 5%, var(--surface)); stroke: var(--line); stroke-width: 1.4; }
.loop .box.last.hi { fill: color-mix(in srgb, var(--danger) 16%, var(--surface)); stroke: var(--danger); }
.loop .ba { font-size: 12px; font-weight: 700; fill: var(--ink); }
.loop .bb { font-size: 13px; font-weight: 800; fill: var(--accent); font-variant-numeric: tabular-nums; }
.loop .bc { font-size: 10px; fill: var(--ink-soft); }
.arr { fill: none; stroke: var(--ink-soft); stroke-width: 2; }
.arr.ret.hi { stroke: var(--danger); }
.arr.ret { stroke-width: 2.6; }
.arr-h { fill: var(--ink-soft); }
.gain { font-size: 13px; font-weight: 800; fill: var(--ink); }
.gain.hi { fill: var(--danger); }
.gain2 { font-size: 12px; font-weight: 700; fill: var(--ink-soft); }
.gain2.hi { fill: var(--danger); }
.minor { stroke-opacity: 0.04; }
.p40 { fill: none; stroke: var(--ink-soft); stroke-width: 1.4; stroke-dasharray: 6 4; }
.fig6 { fill: none; stroke: var(--ink); stroke-width: 1.2; stroke-dasharray: 1.5 3; stroke-linecap: round; }
.lim { fill: none; stroke: var(--danger); stroke-width: 1.6; opacity: 0.45; }
.lim.off { stroke-dasharray: 4 3; }
.lim.cur { stroke-width: 2.8; opacity: 1; }
.op { fill: var(--accent); stroke: var(--line); stroke-width: 2; }
.op.bad { fill: var(--danger); }
.chartkeys { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.75rem; color: var(--ink-soft); }
.chartkeys li { display: inline-flex; align-items: center; gap: 6px; }
.chartkeys .sw { width: 20px; height: 0; border-top: 2.5px solid var(--danger); }
.chartkeys .sw.lim.off { border-top-style: dashed; }
.chartkeys .sw.p40 { border-top: 2px dashed var(--ink-soft); }
.chartkeys .sw.fig6 { border-top: 2px dotted var(--ink); }
</style>

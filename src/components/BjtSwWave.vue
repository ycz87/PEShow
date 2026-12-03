<script setup lang="ts">
// 2.4-1 开关波形与四个时间：MJE13007 手册的电阻负载测试电路（U_CC = 125 V、R_L = 25 Ω、I_B1 = I_B2 = 1 A）。
// 一个游标走完开通窗（0–1 µs）与关断窗（关断前 0.2 µs 到之后 2.4 µs），中间导通的十几微秒略去。
// 下排：此刻器件里存的电荷（基区电子、N⁻ 空穴）与 N⁻ 的空穴分布。数据来自电荷控制模型（bjtSwitch.ts）
import { computed } from 'vue'
import Bi from './Bi.vue'
import BjtWavePlot, { type WaveSpan } from './BjtWavePlot.vue'
import { fillBi, tx } from '../app/settings'
import { logScale, toPath } from '../app/chartAxis'
import { useTimeCursor } from '../app/useTimeCursor'
import { BJT } from '../engine/physics/bjt'
import { holeProfile } from '../devices/power-bjt/staticData'
import { OFF_PRE, OFF_W, ON_W, S_ON, SW_DEF as R, frameAt, timeOf } from '../devices/power-bjt/swData'
import { UI_SW as U } from '../devices/power-bjt/sections/uiSwitch'

const c = useTimeCursor(1, 14)
const t = computed(() => timeOf(c.t.value))
const fr = computed(() => frameAt(R, t.value))
const tOff = R.tOff
const onSpans: WaveSpan[] = [
  { t1: 0, t2: R.td, label: 't_d', row: 0 },
  { t1: R.td, t2: R.td + R.tr, label: 't_r', row: 1 },
]
const offSpans: WaveSpan[] = [
  { t1: tOff, t2: tOff + R.ts, label: 't_s', row: 0 },
  { t1: tOff + R.ts, t2: tOff + R.ts + R.tf, label: 't_f', row: 1 },
]
const phase = computed(() => {
  const x = t.value
  if (x < R.td) return U.phase.delay
  if (x < R.td + R.tr) return U.phase.rise
  if (x < tOff) return U.phase.on
  // 存储阶段：集电结在基区一侧还正偏（饱和、准饱和）为前段，转为反偏（回到放大区）为末段
  if (x < tOff + R.ts) return fr.value.Ubci > 0 ? U.phase.store : U.phase.storeEnd
  if (x < tOff + R.ts + R.tf) return U.phase.fall
  // 降到 10 % 以后：基极还在抽剩下的电荷，抽完（基极电流回到零）才算截止
  return fr.value.ib < 0 ? U.phase.tail : U.phase.off
})
const done = computed(() => c.t.value >= 0.999)
/** 游标时刻：开通窗写绝对时间，关断窗写"关断后多少" */
const tLabel = computed(() => {
  const x = t.value
  if (x < tOff - OFF_PRE / 2) {
    const v = `${(x * 1e6).toFixed(2)} µs`
    return { zh: v, en: v }
  }
  return fillBi(U.afterOff, { t: ((x - tOff) * 1e6).toFixed(2) })
})

// ── 存储电荷：N⁻ 空穴分布（对数）与两个电荷条 ──
const PW = 300
const PH = 150
const pm = { l: 40, r: 8, t: 10, b: 24 }
const WUM = BJT.WC * 1e4
const PX = (um: number) => pm.l + (um / WUM) * (PW - pm.l - pm.r)
const PY = logScale(1e13, 1e17, PH - pm.b, pm.t)
const prof = computed(() => {
  const f = fr.value
  if (f.p0 < 1e13) return ''
  const pts = holeProfile({ Ic: Math.max(f.Ic, 1e-3), p0: f.p0, pW: f.pW }).filter((q) => q.p > 5e12).map((q) => [q.x * 1e4, q.p] as [number, number])
  if (!pts.length) return ''
  const last = pts[pts.length - 1]
  if (last[0] < WUM - 0.01) pts.push([last[0], 5e12])
  return toPath(pts, PX, PY)
})
const QMAX = 2.6e-6
const barW = (q: number) => `${Math.min(100, (Math.max(0, q) / QMAX) * 100)}%`
const sScrub = (e: Event) => c.seek(+(e.target as HTMLInputElement).value / 1000)
</script>

<template>
  <section class="stage panel">
    <div class="scrub">
      <button class="btn primary" @click="c.toggle()"><Bi :t="c.playing.value ? U.pause : U.play" /></button>
      <button class="btn" @click="c.replay()"><Bi :t="U.replay" /></button>
      <label class="bias">
        <span class="bias-name"><Bi :t="U.time" /></span>
        <input type="range" min="0" max="1000" step="1" :value="Math.round(c.t.value * 1000)" @input="sScrub" />
        <output class="bias-val"><Bi :t="tLabel" /></output>
      </label>
    </div>

    <div class="pst-grid even">
      <figure class="chart sp" :class="{ dim: c.t.value >= S_ON }">
        <h3 class="panel-title"><Bi :t="U.onTitle" /></h3>
        <BjtWavePlot :frames="R.frames" :t0="0" :t1="ON_W" :cursor="c.t.value < S_ON ? t : ON_W" :spans="onSpans" :ics="R.Ics" />
      </figure>
      <figure class="chart sp" :class="{ dim: c.t.value < S_ON }">
        <h3 class="panel-title"><Bi :t="U.offTitle" /></h3>
        <BjtWavePlot :frames="R.frames" :t0="tOff - OFF_PRE" :t1="tOff - OFF_PRE + OFF_W" :origin="tOff" :cursor="c.t.value >= S_ON ? t : tOff - OFF_PRE" :spans="offSpans" :ics="R.Ics" />
      </figure>
    </div>
    <p class="pst-state"><Bi :t="phase" /></p>

    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.stored" /></h3>
        <div class="bars">
          <span class="bar-name"><Bi :t="U.qf" /></span>
          <span class="bar"><i class="qf" :style="{ width: barW(fr.QF) }" /></span>
          <b>{{ (fr.QF * 1e6).toFixed(2) }} µC</b>
          <span class="bar-name"><Bi :t="U.qc" /></span>
          <span class="bar"><i class="qc" :style="{ width: barW(fr.QC) }" /></span>
          <b>{{ (fr.QC * 1e6).toFixed(2) }} µC</b>
        </div>
        <small class="qnote"><Bi :t="U.qNote" /></small>
        <svg :viewBox="`0 0 ${PW} ${PH}`" class="plot prof" role="img" :aria-label="tx(U.profile)">
          <rect :x="pm.l" :y="pm.t" :width="PW - pm.l - pm.r" :height="PH - pm.t - pm.b" class="frame" />
          <line :x1="pm.l" :x2="PW - pm.r" :y1="PY(BJT.NC)" :y2="PY(BJT.NC)" class="nc" />
          <text :x="pm.l - 4" :y="PY(1e17) + 4" text-anchor="end" class="tk">10¹⁷</text>
          <text :x="pm.l - 4" :y="PY(1e15) + 4" text-anchor="end" class="tk">10¹⁵</text>
          <text :x="pm.l - 4" :y="PY(1e13) + 4" text-anchor="end" class="tk">10¹³</text>
          <text :x="pm.l" :y="PH - 6" class="tk">0</text>
          <text :x="PW - pm.r" :y="PH - 6" text-anchor="end" class="tk">60 µm</text>
          <path v-if="prof" :d="prof" class="p" />
          <text v-else :x="(pm.l + PW - pm.r) / 2" :y="PY(1e14)" text-anchor="middle" class="none">{{ tx(fr.Ubci > 0 ? U.belowRange : U.noHoles) }}</text>
        </svg>
        <figcaption class="cap"><Bi :t="U.profile" /></figcaption>
      </figure>
      <div class="pst-side">
        <dl class="pst-ro">
          <dt>i_B</dt>
          <dd><b>{{ fr.ib.toFixed(2) }}</b> A</dd>
          <dt>i_C</dt>
          <dd><b class="acc">{{ fr.Ic.toFixed(2) }}</b> A</dd>
          <dt>u_CE</dt>
          <dd><b class="pot">{{ fr.Uce.toFixed(fr.Uce < 10 ? 2 : 0) }}</b> V</dd>
          <template v-if="done">
            <dt>t_d / t_r</dt>
            <dd><b>{{ (R.td * 1e9).toFixed(0) }}</b> ns / <b>{{ (R.tr * 1e9).toFixed(0) }}</b> ns</dd>
            <dt>t_s / t_f</dt>
            <dd><b class="danger">{{ (R.ts * 1e9).toFixed(0) }}</b> ns / <b>{{ (R.tf * 1e9).toFixed(0) }}</b> ns</dd>
            <dt>U_CE(sat)</dt>
            <dd><b>{{ R.Usat.toFixed(2) }}</b> V</dd>
          </template>
        </dl>
        <p class="pst-note small"><Bi :t="U.dsCompare" /></p>
      </div>
    </div>
    <p class="scaled"><Bi :t="U.scaled" /></p>
  </section>
</template>

<style scoped>
.scrub { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.scrub .bias { flex: 1 1 300px; }
.dim { opacity: 0.55; transition: opacity 0.3s; }
.bars { display: grid; grid-template-columns: auto 1fr auto; gap: 4px 10px; align-items: center; font-size: 0.82rem; }
.bar { height: 12px; border-radius: 6px; background: color-mix(in srgb, var(--ink) 10%, transparent); overflow: hidden; }
.bar i { display: block; height: 100%; }
.bar i.qf { background: var(--electron); }
.bar i.qc { background: var(--hole); }
.bars b { font-family: var(--font-display); font-variant-numeric: tabular-nums; }
.prof { max-width: 460px; }
.frame { fill: none; stroke: var(--ink); stroke-opacity: 0.3; }
.nc { stroke: var(--ink-soft); stroke-dasharray: 5 4; }
.tk { font-size: 10px; fill: var(--ink-soft); }
.p { fill: none; stroke: var(--hole); stroke-width: 2.6; }
.none { font-size: 11px; font-weight: 700; fill: var(--ink-soft); }
.cap { font-size: 0.75rem; color: var(--ink-soft); }
.qnote { color: var(--ink-soft); font-size: 0.72rem; }
.small { font-size: 0.8rem; }
</style>

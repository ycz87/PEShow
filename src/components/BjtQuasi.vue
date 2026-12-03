<script setup lang="ts">
// 2.3-2 准饱和：基极电流固定，把 U_CE 从高往低拖。
//  上：器件条（发射区 / 基区 / N⁻ / 衬底），N⁻ 按空穴浓度着色；中：N⁻ 区的空穴、电子浓度（对数，模型）；
//  右：读数与这一条输出特性上的工作点。空穴分布来自 Kull 模型的同一组假设（staticData.holeProfile）
import { computed, ref, useId } from 'vue'
import Bi from './Bi.vue'
import { fillBi, tx } from '../app/settings'
import { logScale, logTicks, pow10Label, toPath } from '../app/chartAxis'
import { useSlider } from '../app/useSlider'
import { BJT, pointIb } from '../engine/physics/bjt'
import { holeProfile, outputCurve, regionOf } from '../devices/power-bjt/staticData'
import { UI_STATIC as U } from '../devices/power-bjt/sections/uiStatic'

const IB = 0.35
const U_MAX = 20
const uce = ref(14)
const uSlider = useSlider(() => uce.value, (v) => (uce.value = v))
const op = computed(() => pointIb(IB, uce.value))
const region = computed(() => regionOf(op.value, IB))
const prof = computed(() => holeProfile(op.value))
const WUM = BJT.WC * 1e4

// ── 浓度图 ──
const W = 520
const H = 250
const m = { l: 52, r: 16, t: 14, b: 34 }
const PMIN = 1e13
const PMAX = 1e17
const X = (um: number) => m.l + (um / WUM) * (W - m.l - m.r)
const Y = logScale(PMIN, PMAX, H - m.b, m.t)
const ticks = logTicks(PMIN, PMAX)
const XT = [0, 10, 20, 30, 40, 50, 60]
/** 空穴曲线：到最后一点之后浓度极小，画到图底 */
const pPath = computed(() => {
  const pts = prof.value.filter((q) => q.p > PMIN * 0.5).map((q) => [q.x * 1e4, q.p] as [number, number])
  if (!pts.length) return ''
  const last = pts[pts.length - 1]
  if (last[0] < WUM - 0.01) pts.push([last[0], PMIN * 0.5])
  return toPath(pts, X, Y)
})
const nPath = computed(() => {
  const pts = prof.value.map((q) => [q.x * 1e4, BJT.NC + q.p] as [number, number])
  const last = pts[pts.length - 1]
  if (last[0] < WUM) pts.push([last[0], BJT.NC], [WUM, BJT.NC])
  return toPath(pts, X, Y)
})
const hasHoles = computed(() => op.value.p0 > PMIN)
/** 被调制的一段：空穴浓度超过 N_C 的长度 */
const modLen = computed(() => {
  const pts = prof.value
  let x = 0
  for (const q of pts) if (q.p >= BJT.NC) x = q.x
  return op.value.p0 >= BJT.NC ? x * 1e4 : 0
})

// ── 器件条：N⁻ 按空穴浓度着色（对数，N_C 时约一半） ──
const gid = `q-${useId()}`
const stops = computed(() => {
  const list: { off: number; a: number }[] = []
  for (let k = 0; k <= 24; k++) {
    const xu = (WUM * k) / 24
    // 找这一点的空穴浓度（线性插值；超出曲线末端为 0）
    const pts = prof.value
    let p = 0
    for (let j = 1; j < pts.length; j++) {
      if (pts[j].x * 1e4 >= xu) {
        const a = pts[j - 1]
        const b = pts[j]
        const f = (xu - a.x * 1e4) / Math.max(1e-9, (b.x - a.x) * 1e4)
        p = Math.exp(Math.log(Math.max(a.p, 1)) + f * (Math.log(Math.max(b.p, 1)) - Math.log(Math.max(a.p, 1))))
        break
      }
    }
    const lv = Math.max(0, Math.min(1, (Math.log10(Math.max(p, 1)) - 13) / 4))
    list.push({ off: k / 24, a: 0.85 * lv })
  }
  return list
})

// ── 这一条输出特性（小图） ──
const curve = outputCurve(IB, 60, U_MAX)
const SW = 240
const SH = 150
const sm = { l: 30, r: 8, t: 10, b: 22 }
const SX = (u: number) => sm.l + (u / U_MAX) * (SW - sm.l - sm.r)
const SY = (i: number) => SH - sm.b - (i / 7) * (SH - sm.t - sm.b)
const cPath = toPath(curve, SX, SY)
const ibText = fillBi(U.quasi.ib, { ib: IB })
</script>

<template>
  <section class="stage panel">
    <p class="pst-state"><Bi :t="ibText" /></p>
    <figure class="chart sp">
      <h3 class="panel-title"><Bi :t="U.quasi.strip" /></h3>
      <svg viewBox="0 0 520 70" class="plot strip" role="img" :aria-label="tx(U.quasi.strip)">
        <defs>
          <linearGradient :id="gid" x1="0" x2="1" y1="0" y2="0">
            <stop v-for="(s, k) in stops" :key="k" :offset="s.off" stop-color="var(--hole)" :stop-opacity="s.a" />
          </linearGradient>
        </defs>
        <rect x="10" y="14" width="30" height="40" class="lay n heavy" />
        <rect x="40" y="14" width="22" height="40" class="lay p" />
        <rect :x="m.l" y="14" :width="W - m.l - m.r" height="40" class="lay n light" />
        <rect :x="m.l" y="14" :width="W - m.l - m.r" height="40" :fill="`url(#${gid})`" />
        <rect :x="W - m.r" y="14" width="12" height="40" class="lay n heavy" />
        <text x="25" y="38" text-anchor="middle" class="ln">N⁺</text>
        <text x="51" y="38" text-anchor="middle" class="ln">P</text>
        <text :x="(m.l + W - m.r) / 2" y="38" text-anchor="middle" class="ln">N⁻ 60 µm</text>
        <text x="10" y="10" class="sm">E</text>
        <text x="44" y="10" class="sm">B</text>
        <text :x="W - m.r" y="10" class="sm">C</text>
      </svg>
    </figure>

    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.quasi.profile" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.quasi.profile)">
          <g class="grid">
            <line v-for="k in ticks.majors" :key="'g' + k" :x1="m.l" :x2="W - m.r" :y1="Y(10 ** k)" :y2="Y(10 ** k)" />
            <line v-for="x in XT" :key="'gx' + x" :x1="X(x)" :x2="X(x)" :y1="m.t" :y2="H - m.b" />
          </g>
          <g class="ticks">
            <text v-for="k in ticks.majors" :key="'t' + k" :x="m.l - 6" :y="Y(10 ** k) + 4" text-anchor="end">{{ pow10Label(k) }}</text>
            <text v-for="x in XT" :key="'tx' + x" :x="X(x)" :y="H - m.b + 16" text-anchor="middle">{{ x }}</text>
            <text :x="W - m.r" :y="H - 4" text-anchor="end" class="axis-name">x（µm）</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">cm⁻³</text>
          </g>
          <line :x1="m.l" :x2="W - m.r" :y1="Y(BJT.NC)" :y2="Y(BJT.NC)" class="nc" />
          <path :d="nPath" class="n" />
          <path v-if="hasHoles" :d="pPath" class="p" />
          <text v-else :x="(m.l + W - m.r) / 2" :y="Y(3e13)" text-anchor="middle" class="none">{{ tx(region === 'active' ? U.quasi.none : U.quasi.below) }}</text>
        </svg>
        <ul class="keys">
          <li><i class="sw p" /><Bi :t="U.quasi.holes" /></li>
          <li><i class="sw n" /><Bi :t="U.quasi.electrons" /></li>
          <li><i class="sw nc" /><Bi :t="U.quasi.doping" /></li>
        </ul>
      </figure>

      <div class="pst-side">
        <dl class="pst-ro">
          <dt><Bi :t="U.ro.ic" /></dt>
          <dd><b class="acc">{{ op.Ic.toFixed(2) }}</b> A</dd>
          <dt><Bi :t="U.ro.region" /></dt>
          <dd><b class="pot"><Bi :t="U.regions[region]" /></b></dd>
          <dt><Bi :t="U.quasi.width" /></dt>
          <dd><b>{{ modLen.toFixed(0) }}</b> / 60 µm</dd>
          <dt><Bi :t="U.quasi.qc" /></dt>
          <dd><b>{{ (op.Qc * 1e6).toFixed(2) }}</b> µC</dd>
          <dt><Bi :t="U.quasi.uepi" /></dt>
          <dd><b>{{ op.Uepi.toFixed(2) }}</b> V</dd>
        </dl>
        <label class="bias rev">
          <span class="bias-name"><Bi :t="U.uce" /></span>
          <input type="range" min="0.2" :max="U_MAX" step="0.1" :value="uSlider.shown" @input="uSlider.input" @change="uSlider.release" />
          <output class="bias-val">{{ uce.toFixed(1) }}<small> V</small></output>
        </label>
        <figure class="chart sp mini">
          <svg :viewBox="`0 0 ${SW} ${SH}`" class="plot" role="img" :aria-label="tx(U.quasi.curve)">
            <line :x1="sm.l" :x2="SW - sm.r" :y1="SY(0)" :y2="SY(0)" class="ax" />
            <line :x1="sm.l" :x2="sm.l" :y1="SY(0)" :y2="sm.t" class="ax" />
            <path :d="cPath" class="c" />
            <g class="op" :transform="`translate(${SX(uce)} ${SY(op.Ic)})`"><circle r="8" class="halo" /><circle r="4.5" class="dot" /></g>
            <text :x="SW - sm.r" :y="SH - 4" text-anchor="end" class="axl">U_CE</text>
            <text :x="sm.l + 4" :y="sm.t + 8" class="axl">I_C</text>
          </svg>
          <figcaption class="cap"><Bi :t="U.quasi.curve" /></figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>

<style scoped>
.strip { max-height: 90px; }
.lay { stroke: var(--line); stroke-width: 1.2; }
.lay.n { fill: color-mix(in srgb, var(--n-region) 45%, var(--surface)); }
.lay.n.heavy { fill: color-mix(in srgb, var(--n-region) 85%, var(--surface)); }
.lay.n.light { fill: color-mix(in srgb, var(--n-region) 14%, var(--surface)); }
.lay.p { fill: color-mix(in srgb, var(--p-region) 60%, var(--surface)); }
.ln { font-family: var(--font-display); font-weight: 700; font-size: 13px; fill: var(--ink); }
.sm { font-size: 11px; font-weight: 700; fill: var(--ink-soft); }
.nc { stroke: var(--ink-soft); stroke-width: 1.4; stroke-dasharray: 6 5; }
.n { fill: none; stroke: var(--electron); stroke-width: 2.4; }
.p { fill: none; stroke: var(--hole); stroke-width: 3; }
.none { font-size: 12px; font-weight: 700; fill: var(--ink-soft); }
.sw.p { border-color: var(--hole); }
.sw.n { border-color: var(--electron); }
.sw.nc { border-color: var(--ink-soft); border-top-style: dashed; }
.mini { max-width: 280px; }
.ax { stroke: var(--ink); stroke-width: 1.2; }
.c { fill: none; stroke: var(--electron); stroke-width: 2.4; }
.axl { font-size: 10px; fill: var(--ink-soft); }
.cap { font-size: 0.75rem; color: var(--ink-soft); }
</style>

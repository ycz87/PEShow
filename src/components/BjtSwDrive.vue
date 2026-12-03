<script setup lang="ts">
// 2.4-2 基极驱动的取舍：拖动开通电流 I_B1、关断电流 I_B2，开关贝克钳位。
//  左：关断波形（虚线是默认驱动 1 A / 1 A、不钳位）；右：读数。
//  下：当前 I_B2 下，存储时间、饱和压降随 I_B1 的变化（不钳位 / 钳位两条），标出当前的 I_B1
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import BjtWavePlot from './BjtWavePlot.vue'
import { tx } from '../app/settings'
import { toPath } from '../app/chartAxis'
import { useSlider } from '../app/useSlider'
import { OFF_PRE, SW_DEF, runSwitch, switchSummary } from '../devices/power-bjt/swData'
import { UI_SW as US } from '../devices/power-bjt/sections/uiSwitch'

const U = US.drive
const ib1 = ref(1)
const ib2 = ref(1)
const baker = ref(false)
const s1 = useSlider(() => ib1.value, (v) => (ib1.value = v))
const s2 = useSlider(() => ib2.value, (v) => (ib2.value = v))
const r = computed(() => runSwitch(ib1.value, ib2.value, baker.value))
const tOff = SW_DEF.tOff
/** 关断窗：当前与默认两组都画到降到 10 % 之后一点（I_B2 小时下降要好几微秒），至少 2.5 µs，不超过算出来的最后一帧 */
const need = (x: typeof SW_DEF) => (Number.isFinite(x.tf) ? OFF_PRE + x.ts + x.tf + 0.4e-6 : x.frames[x.frames.length - 1].t - (tOff - OFF_PRE))
const win = computed(() => {
  const x = r.value
  const end = x.frames[x.frames.length - 1].t - (tOff - OFF_PRE)
  return Math.min(Math.max(end, need(SW_DEF)), Math.max(2.5e-6, need(x), need(SW_DEF)))
})
const ns = (v: number) => (Number.isFinite(v) ? (v * 1e9).toFixed(0) : '—')

// ── t_s、U_CE(sat) 随 I_B1 的变化 ──
/** 与滑块同样的档距（0.05 A）取点，曲线在每个可选档位都与读数一致 */
const IB1S = Array.from({ length: 33 }, (_, k) => +(0.4 + 0.05 * k).toFixed(2))
const sweep = computed(() =>
  [false, true].map((bk) => IB1S.map((b) => {
    const x = switchSummary(b, ib2.value, bk)
    return { b, ts: x.ts, us: x.Usat }
  })),
)
const W = 460
const H = 200
const m = { l: 44, r: 44, t: 14, b: 30 }
const X = (b: number) => m.l + ((b - 0.4) / 1.6) * (W - m.l - m.r)
const tsMax = computed(() => Math.max(1e-6, ...sweep.value.flat().map((p) => p.ts).filter(Number.isFinite)) * 1.1)
const YT = (ts: number) => H - m.b - (ts / tsMax.value) * (H - m.t - m.b)
const US_MAX = 5
const YU = (u: number) => H - m.b - (Math.min(US_MAX, u) / US_MAX) * (H - m.t - m.b)
const paths = computed(() => sweep.value.map((list) => ({ ts: toPath(list.map((p) => [p.b, p.ts]), X, YT), us: toPath(list.map((p) => [p.b, p.us]), X, YU) })))
const tsTicks = computed(() => {
  const top = tsMax.value * 1e6
  const step = top > 4 ? 1 : 0.5
  const out: number[] = []
  for (let v = 0; v <= top; v += step) out.push(+v.toFixed(1))
  return out
})
const notSat = computed(() => r.value.Usat > 1.6 && !baker.value)
</script>

<template>
  <section class="stage panel">
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.wave" /></h3>
        <BjtWavePlot :frames="r.frames" :base="SW_DEF.frames" :t0="tOff - OFF_PRE" :t1="tOff - OFF_PRE + win" :origin="tOff" :ics="r.Ics" :i-max="7" cur="iL" />
        <p class="clamp-note"><Bi :t="U.clampNote" /></p>
      </figure>
      <div class="pst-side">
        <label class="bias fwd">
          <span class="bias-name"><Bi :t="U.ib1" /></span>
          <input type="range" min="0.4" max="2" step="0.05" :value="s1.shown" @input="s1.input" @change="s1.release" />
          <output class="bias-val">{{ ib1.toFixed(2) }}<small> A</small></output>
        </label>
        <label class="bias rev">
          <span class="bias-name"><Bi :t="U.ib2" /></span>
          <input type="range" min="0" max="2" step="0.05" :value="s2.shown" @input="s2.input" @change="s2.release" />
          <output class="bias-val">{{ ib2.toFixed(2) }}<small> A</small></output>
        </label>
        <div class="seg" role="group" :aria-label="tx(U.baker)">
          <span class="seg-name"><Bi :t="U.baker" /></span>
          <button :aria-pressed="!baker" @click="baker = false"><Bi :t="U.off" /></button>
          <button :aria-pressed="baker" @click="baker = true"><Bi :t="U.on" /></button>
        </div>
        <dl class="pst-ro">
          <dt><Bi :t="U.usat" /></dt>
          <dd><b :class="{ danger: notSat }">{{ r.Usat.toFixed(2) }}</b> V</dd>
          <dt><Bi :t="U.qon" /></dt>
          <dd><b>{{ (r.QCon * 1e6).toFixed(2) }}</b> µC</dd>
          <dt>t_r</dt>
          <dd><b>{{ ns(r.tr) }}</b> ns</dd>
          <dt>t_s</dt>
          <dd><b class="danger">{{ ns(r.ts) }}</b> ns</dd>
          <dt>t_f</dt>
          <dd><b>{{ ns(r.tf) }}</b> ns</dd>
        </dl>
        <p v-if="notSat" class="pst-state warn"><Bi :t="U.notSat" /></p>
        <p v-if="ib2 < 0.05" class="pst-state warn"><Bi :t="U.noRev" /></p>
      </div>
    </div>

    <figure class="chart sp">
      <h3 class="panel-title"><Bi :t="U.trade" /></h3>
      <svg :viewBox="`0 0 ${W} ${H}`" class="plot trade" role="img" :aria-label="tx(U.trade)">
        <g class="grid">
          <line v-for="b in [0.4, 0.8, 1.2, 1.6, 2]" :key="'g' + b" :x1="X(b)" :x2="X(b)" :y1="m.t" :y2="H - m.b" />
        </g>
        <g class="ticks">
          <text v-for="b in [0.4, 0.8, 1.2, 1.6, 2]" :key="'tx' + b" :x="X(b)" :y="H - m.b + 15" text-anchor="middle">{{ b }}</text>
          <text v-for="v in tsTicks" :key="'ts' + v" :x="m.l - 5" :y="YT(v * 1e-6) + 4" text-anchor="end">{{ v }}</text>
          <text v-for="u in [0, 1, 2, 3, 4, 5]" :key="'tu' + u" :x="W - m.r + 5" :y="YU(u) + 4">{{ u }}</text>
          <text :x="(m.l + W - m.r) / 2" :y="H - 2" text-anchor="middle" class="axis-name">I_B1（A）</text>
          <text :x="m.l" :y="m.t - 3" class="axis-name ts-c">{{ tx(U.tsAxis) }}</text>
          <text :x="W - m.r" :y="m.t - 3" text-anchor="end" class="axis-name us-c">{{ tx(U.usAxis) }}</text>
        </g>
        <path :d="paths[0].ts" class="ts" />
        <path :d="paths[1].ts" class="ts clamp" />
        <path :d="paths[0].us" class="us" />
        <path :d="paths[1].us" class="us clamp" />
        <line :x1="X(ib1)" :x2="X(ib1)" :y1="m.t" :y2="H - m.b" class="cursor" />
      </svg>
      <ul class="keys">
        <li><i class="sw ts" /><Bi :t="U.tsAxis" />（<Bi :t="U.noClamp" />）</li>
        <li><i class="sw ts clamp" /><Bi :t="U.tsAxis" />（<Bi :t="U.clamp" />）</li>
        <li><i class="sw us" /><Bi :t="U.usAxis" />（<Bi :t="U.noClamp" />）</li>
        <li><i class="sw us clamp" /><Bi :t="U.usAxis" />（<Bi :t="U.clamp" />）</li>
      </ul>
    </figure>
    <p class="pst-note"><Bi :t="U.rule" /></p>
    <p class="scaled"><Bi :t="US.scaled" /></p>
  </section>
</template>

<style scoped>
.seg { align-self: flex-start; align-items: center; }
.seg-name { font-weight: 700; font-size: 0.85rem; margin-right: 6px; }
.trade { max-width: 640px; }
.clamp-note { margin: 0; font-size: 0.78rem; color: var(--ink-soft); }
.ts { fill: none; stroke: var(--danger); stroke-width: 2.6; }
.us { fill: none; stroke: var(--potential); stroke-width: 2.6; }
.clamp { stroke-dasharray: 7 5; }
.ts-c { fill: var(--danger); }
.us-c { fill: var(--potential); }
.cursor { stroke: var(--accent); stroke-width: 1.6; }
.sw.ts { border-color: var(--danger); }
.sw.us { border-color: var(--potential); }
.sw.clamp { border-top-style: dashed; }
</style>

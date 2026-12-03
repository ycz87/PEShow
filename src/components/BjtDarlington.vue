<script setup lang="ts">
// 2.6-1 达林顿与 GTR 模块：左边是达林顿接法（T1 驱动 T2，T2 的基极–发射极之间并电阻 R2 和加速二极管），
// 各支路标出电流；右边对比单管与达林顿：所需基极电流、总增益、导通压降（估算见 devices/power-bjt/darlington.ts）
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { FORCED_D, darlington, darlingtonSat, single } from '../devices/power-bjt/darlington'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.dar
const ic = ref(5)
const d = computed(() => darlington(ic.value))
const s = computed(() => single(ic.value))
const ds = computed(() => darlingtonSat(ic.value))
const amp = (i: number) => (i >= 1 ? `${i.toFixed(2)} A` : `${(i * 1000).toFixed(i < 0.01 ? 1 : 0)} mA`)
</script>

<template>
  <section class="stage panel">
    <div class="pst-grid">
      <figure class="chart sp">
        <svg viewBox="0 0 480 300" class="plot" role="img" :aria-label="tx(U.pair)">
          <!-- 集电极母线 -->
          <path d="M150 40 H400 M200 40 V78 M360 40 V128" class="w" />
          <text x="408" y="45" class="term">C</text>
          <!-- 驱动管 T1 -->
          <path d="M150 100 V140 M150 108 L200 84 V78 M150 132 L200 156 V176" class="w" />
          <path d="M190 151 L179 153 L184 143 Z" class="arr" />
          <path d="M40 120 H150" class="w" />
          <text x="22" y="125" class="term">B</text>
          <text x="112" y="94" class="t-name">{{ tx(U.t1) }}</text>
          <!-- T1 的发射极接 T2 的基极 -->
          <path d="M200 176 V196 H290 V170 H310" class="w" />
          <circle cx="240" cy="196" r="3.5" class="node" />
          <circle cx="290" cy="196" r="3.5" class="node" />
          <!-- 输出管 T2 -->
          <path d="M310 150 V190 M310 158 L360 134 V128 M310 182 L360 206 V280" class="w" />
          <path d="M350 201 L339 203 L344 193 Z" class="arr" />
          <text x="372" y="172" class="t-name">{{ tx(U.t2) }}</text>
          <!-- R2：T2 的基极到发射极 -->
          <path d="M290 196 V214 M290 246 V262 H360" class="w" />
          <rect x="282" y="214" width="16" height="32" rx="3" class="res" />
          <text x="304" y="236" class="lbl">R2</text>
          <!-- 加速二极管：从 T2 的基极（阳极）接到外部基极 B（阴极），关断时直接抽 T2 的基极 -->
          <path d="M240 196 V236 H162 M149 236 H90 V120" class="w" />
          <path d="M162 226 L150 236 L162 246 Z" class="diode" />
          <path d="M149 226 V246" class="w" />
          <text x="156" y="264" text-anchor="middle" class="lbl">{{ tx(U.speedup) }}</text>
          <circle cx="90" cy="120" r="3.5" class="node" />
          <text x="370" y="292" class="term">E</text>
          <!-- 电流标注 -->
          <text x="40" y="110" class="cur b">I_B = {{ amp(d.Ib) }}</text>
          <text x="208" y="70" class="cur c">I_C1 = {{ amp(d.Ic1) }}</text>
          <text x="368" y="110" class="cur c">I_C2 = {{ amp(d.Ic2) }}</text>
          <text x="196" y="214" class="cur e">I_B2 = {{ amp(d.Ib2) }}</text>
          <text x="270" y="30" class="cur c">I_C = {{ ic.toFixed(1) }} A</text>
        </svg>
      </figure>
      <div class="pst-side">
        <label class="bias fwd">
          <span class="bias-name"><Bi :t="U.ic" /></span>
          <input v-model.number="ic" type="range" min="1" max="8" step="0.5" />
          <output class="bias-val">{{ ic.toFixed(1) }}<small> A</small></output>
        </label>
      </div>
    </div>
    <table class="tt">
      <thead>
        <tr><th /><th><Bi :t="U.single" /></th><th><Bi :t="U.pair" /></th></tr>
      </thead>
      <tbody>
        <tr><td><Bi :t="U.ib" /></td><td>{{ amp(s.Ib) }}</td><td class="acc">{{ amp(d.Ib) }}</td></tr>
        <tr><td><Bi :t="U.gain" /></td><td>{{ s.beta.toFixed(1) }}</td><td class="acc">{{ d.gain.toFixed(0) }}（β₁ {{ d.beta1.toFixed(0) }} × β₂ {{ d.beta2.toFixed(0) }}）</td></tr>
        <tr><td><Bi :t="U.satIb" /></td><td>I_C/5 = {{ amp(ic / 5) }}</td><td class="acc">I_C/{{ FORCED_D }} = {{ amp(ic / FORCED_D) }}</td></tr>
        <tr><td><Bi :t="U.usat" /></td><td>{{ s.Usat.toFixed(2) }} V</td><td class="danger">{{ ds ? ds.Usat.toFixed(2) : '—' }} V<small v-if="ds"> = {{ ds.Uce1.toFixed(2) }} + {{ ds.Ube2.toFixed(2) }}</small></td></tr>
      </tbody>
    </table>
    <p class="pst-note small"><Bi :t="U.usatNote" /></p>
    <p class="pst-note"><Bi :t="U.module" /></p>
  </section>
</template>

<style scoped>
.w { fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linejoin: round; }
.node { fill: var(--ink); }
.arr, .diode { fill: var(--ink); }
.res { fill: none; stroke: var(--ink); stroke-width: 2.2; }
.term { font-family: var(--font-display); font-weight: 800; font-size: 16px; fill: var(--ink); }
.t-name { font-size: 12px; font-weight: 700; fill: var(--ink-soft); }
.lbl { font-size: 11px; fill: var(--ink-soft); }
.cur { font-size: 11.5px; font-weight: 700; font-variant-numeric: tabular-nums; }
.cur.b { fill: var(--hole); }
.cur.c { fill: var(--electron); }
.cur.e { fill: var(--accent); }
.tt { border-collapse: collapse; width: 100%; font-size: 0.84rem; }
.tt td + td { white-space: nowrap; }
.tt th, .tt td { padding: 5px 8px; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); vertical-align: top; }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.tt .acc { color: var(--accent); font-weight: 700; }
.tt .danger { color: var(--danger); font-weight: 700; }
.tt small { color: var(--ink-soft); font-weight: 400; }
.small { font-size: 0.8rem; }
</style>

<script setup lang="ts">
// 2.3-4 阻断：同一只管子，基极反偏 / 短路 / 经电阻 / 开路，阻断特性（I_C 对数、U_CE 线性）不同。
// 左：四条曲线（选中的加粗），10 mA 测试电流的水平线与交点；右：这种接法的电路小图（漏电流往哪走）与读数
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { logScale, logTicks, pow10Label, toPath } from '../app/chartAxis'
import { U_CBO } from '../engine/physics/bjt'
import { I_SUS, R_BE, blockCurve, blockVoltage, type BaseConn } from '../devices/power-bjt/staticData'
import { UI_STATIC as US } from '../devices/power-bjt/sections/uiStatic'

const U = US.block
const CONNS: BaseConn[] = ['cex', 'ces', 'cer', 'ceo']
const sel = ref<BaseConn>('ceo')

const W = 540
const H = 320
const m = { l: 50, r: 14, t: 14, b: 34 }
const UMAX = 800
const IMIN = 1e-10
const IMAX = 1
const X = (u: number) => m.l + (u / UMAX) * (W - m.l - m.r)
const Y = logScale(IMIN, IMAX, H - m.b, m.t)
const yt = logTicks(IMIN, IMAX)
const XT = [0, 200, 400, 600, 800]
const curves = CONNS.map((c) => ({ c, d: toPath(blockCurve(c), X, Y), u: blockVoltage(c) }))
const at = computed(() => curves.find((x) => x.c === sel.value)!)
</script>

<template>
  <section class="stage panel">
    <div class="seg conns" role="group" :aria-label="tx(U.title)">
      <button v-for="c in CONNS" :key="c" :aria-pressed="sel === c" @click="sel = c"><Bi :t="U.conns[c]" /></button>
    </div>
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.title" /></h3>
        <svg :viewBox="`0 0 ${W} ${H}`" class="plot" role="img" :aria-label="tx(U.title)">
          <g class="grid">
            <line v-for="e in yt.majors" :key="'g' + e" :x1="m.l" :x2="W - m.r" :y1="Y(10 ** e)" :y2="Y(10 ** e)" />
            <line v-for="u in XT" :key="'gx' + u" :x1="X(u)" :x2="X(u)" :y1="m.t" :y2="H - m.b" />
          </g>
          <g class="ticks">
            <text v-for="e in yt.majors.filter((e) => e % 2 === 0)" :key="'t' + e" :x="m.l - 5" :y="Y(10 ** e) + 4" text-anchor="end">{{ pow10Label(e) }}</text>
            <text v-for="u in XT" :key="'tx' + u" :x="X(u)" :y="H - m.b + 16" text-anchor="middle">{{ u }}</text>
            <text :x="W - m.r" :y="H - 3" text-anchor="end" class="axis-name">U_CE（V）</text>
            <text :x="m.l + 4" :y="m.t + 10" class="axis-name">I_C（A）</text>
          </g>
          <line :x1="m.l" :x2="W - m.r" :y1="Y(I_SUS)" :y2="Y(I_SUS)" class="test" />
          <text :x="m.l + 6" :y="Y(I_SUS) - 5" class="test-t">{{ tx(U.test) }}</text>
          <line :x1="X(U_CBO)" :x2="X(U_CBO)" :y1="m.t" :y2="H - m.b" class="cbo" />
          <text :x="X(U_CBO) - 4" :y="H - m.b - 6" text-anchor="end" class="cbo-t">U_CBO ≈ {{ U_CBO.toFixed(0) }} V</text>
          <path v-for="c in curves" :key="c.c" :d="c.d" class="curve" :class="[c.c, { on: sel === c.c }]" />
          <circle :cx="X(at.u)" :cy="Y(I_SUS)" r="6" class="opdot" />
        </svg>
      </figure>
      <div class="pst-side">
        <svg viewBox="0 0 250 150" class="circ" role="img" :aria-label="tx(U.conns[sel])">
          <!-- 晶体管：基极竖线、集电极、发射极 -->
          <path d="M110 40 V110 M110 58 L150 30 V12 M110 92 L150 120 V140" class="w" />
          <path d="M143 115 L132 115 L137 106 Z" class="arr" />
          <!-- 集射之间接测试电源 U_CE：长极板（正极）接集电极 -->
          <path d="M150 12 H196 V68 M196 82 V140 H150" class="w" />
          <path d="M182 68 H210 M189 82 H203" class="w" />
          <text x="214" y="72" class="lbl">+</text>
          <text x="214" y="90" class="lbl">U_CE</text>
          <!-- 基极接法 -->
          <path d="M110 75 H70" class="w" />
          <g v-if="sel === 'cex'">
            <!-- 反偏电源：短极板（负极）接基极，长极板（正极）接发射极 -->
            <path d="M70 75 V96 M64 96 H76 M58 104 H82 M70 104 V140 H150" class="w" />
            <text x="50" y="100" class="lbl">−</text>
            <text x="50" y="116" class="lbl">+</text>
          </g>
          <path v-else-if="sel === 'ces'" d="M70 75 V140 H150" class="w" />
          <g v-else-if="sel === 'cer'">
            <path d="M70 75 V88 M70 120 V140 H150" class="w" />
            <rect x="62" y="88" width="16" height="32" rx="3" class="res" />
            <text x="36" y="108" class="lbl">{{ R_BE.cer }} Ω</text>
          </g>
          <g v-else>
            <circle cx="68" cy="75" r="4" class="open" />
            <text x="22" y="72" class="lbl">{{ tx(U.open) }}</text>
          </g>
          <!-- 漏电流的去向 -->
          <path v-if="sel === 'ceo'" d="M150 30 L118 54" class="leak" marker-end="url(#blk-arr)" />
          <path v-else d="M150 30 L118 54 M108 75 H76" class="leak" marker-end="url(#blk-arr)" />
          <defs>
            <marker id="blk-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" class="leak-h" /></marker>
          </defs>
        </svg>
        <dl class="pst-ro">
          <dt><Bi :t="U.atTest" /></dt>
          <dd><b class="danger">{{ at.u.toFixed(0) }}</b> V</dd>
          <dt><Bi :t="U.ds" /></dt>
          <dd>{{ U.dsVal[sel] }}</dd>
        </dl>
        <p class="pst-note"><Bi :t="U.why[sel]" /></p>
      </div>
    </div>
    <table class="tt">
      <tbody>
        <tr>
          <td v-for="c in curves" :key="c.c" :class="{ on: sel === c.c }"><Bi :t="U.conns[c.c]" /><br /><b>{{ c.u.toFixed(0) }} V</b></td>
        </tr>
      </tbody>
    </table>
    <p class="pst-state"><Bi :t="U.order" /></p>
    <p class="scaled"><Bi :t="U.scaled" /></p>
  </section>
</template>

<style scoped>
.conns { align-self: flex-start; flex-wrap: wrap; }
.curve { fill: none; stroke-width: 1.8; opacity: 0.45; }
.curve.on { stroke-width: 3.4; opacity: 1; }
.curve.cex { stroke: var(--field); }
.curve.ces { stroke: var(--electron); }
.curve.cer { stroke: var(--heat-out); }
.curve.ceo { stroke: var(--danger); }
.test { stroke: var(--ink-soft); stroke-width: 1.2; stroke-dasharray: 6 4; }
.test-t { font-size: 10.5px; fill: var(--ink-soft); }
.cbo { stroke: var(--ink-soft); stroke-width: 1; stroke-dasharray: 2 4; }
.cbo-t { font-size: 10.5px; fill: var(--ink-soft); }
.opdot { fill: var(--accent); stroke: var(--line); stroke-width: 2; }
.circ { width: 100%; max-width: 260px; height: auto; }
.w { fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linejoin: round; }
.arr { fill: var(--ink); }
.res { fill: none; stroke: var(--ink); stroke-width: 2.2; }
.open { fill: var(--surface); stroke: var(--ink); stroke-width: 2; }
.lbl { font-size: 12px; font-weight: 700; fill: var(--ink-soft); }
.leak { fill: none; stroke: var(--danger); stroke-width: 2.4; stroke-dasharray: 5 3; }
.leak-h { fill: var(--danger); }
.tt { border-collapse: collapse; width: 100%; font-size: 0.82rem; }
.tt td { padding: 6px 8px; text-align: center; border: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); color: var(--ink-soft); }
.tt td.on { color: var(--ink); background: color-mix(in srgb, var(--accent) 14%, transparent); }
.tt b { font-family: var(--font-display); font-size: 1.05rem; color: var(--ink); }
</style>

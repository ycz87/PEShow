<script setup lang="ts">
// 1.5-3 怎样做到软恢复：同样存储电荷下的两种载流子分布（模型算出）。A 示例 PiN（强阳极，τ = 0.2 µs），
// B 弱阳极（γ = 0.35）+ τ = 0.5 µs；对比表、为什么、三种做法，以及模型的局限（软度仍算不准）
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import PinPlasmaPlot from './PinPlasmaPlot.vue'
import { sci } from '../app/format'
import { SOFT_DESIGN, TAU_REF, offAt, steady } from '../devices/power-diode/fastData'
import { recoveryDidt, turnOff } from '../engine/physics/pinTransient'
import { pinMat } from '../engine/physics/pin'
import { toSeries } from '../devices/power-diode/dynWaves'
import { UI_FAST } from '../devices/power-diode/sections/uiFast'
import { UI } from '../devices/power-diode/sections/ui'

const S = UI_FAST.soft
const A = steady(TAU_REF)
const B = steady(SOFT_DESIGN.tau, SOFT_DESIGN.gamma)
const pMax = Math.max(...A.frame.p, ...B.frame.p)
const end = (p: Float32Array, last: boolean) => sci(p[last ? p.length - 1 : 0])
const sA = offAt(TAU_REF).r.S
const bs = toSeries(turnOff({ m: pinMat(25, SOFT_DESIGN.tau), gamma: SOFT_DESIGN.gamma }, 0.7e-6, 1e-9, 'didt'))
const sB = recoveryDidt(bs.t, bs.i, bs.u).S
</script>

<template>
  <section class="stage panel">
    <h3 class="panel-title"><Bi :t="S.title" /></h3>
    <div class="pst-grid even">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="S.a" /></h3>
        <PinPlasmaPlot :frame="A.frame" :x="A.x" :p-max="pMax" />
      </figure>
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="S.b" /></h3>
        <PinPlasmaPlot :frame="B.frame" :x="B.x" :p-max="pMax" />
      </figure>
    </div>
    <div class="pst-grid">
      <table class="cmp">
        <thead>
          <tr><th v-for="(h, k) in S.head" :key="k"><Bi :t="h" /></th></tr>
        </thead>
        <tbody>
          <tr>
            <th><Bi :t="S.shape" /></th>
            <td class="danger"><Bi :t="S.shapeA" /></td>
            <td class="good"><Bi :t="S.shapeB" /></td>
          </tr>
          <tr>
            <th><Bi :t="S.anode" /></th>
            <td>{{ end(A.frame.p, false) }} cm⁻³</td>
            <td>{{ end(B.frame.p, false) }} cm⁻³</td>
          </tr>
          <tr>
            <th><Bi :t="S.cathode" /></th>
            <td>{{ end(A.frame.p, true) }} cm⁻³</td>
            <td class="good">{{ end(B.frame.p, true) }} cm⁻³</td>
          </tr>
          <tr>
            <th>Q_F</th>
            <td>{{ (A.QF * 1e6).toFixed(1) }} µC</td>
            <td>{{ (B.QF * 1e6).toFixed(1) }} µC</td>
          </tr>
          <tr>
            <th>U_F</th>
            <td>{{ A.U.toFixed(2) }} V</td>
            <td class="good">{{ B.U.toFixed(2) }} V</td>
          </tr>
          <tr>
            <th><Bi :t="S.modelS" /></th>
            <td>{{ sA.toFixed(2) }}</td>
            <td>{{ sB.toFixed(2) }}</td>
          </tr>
        </tbody>
      </table>
      <div class="pst-note"><Rich :t="S.why" /></div>
    </div>
    <div class="pst-note"><Rich :t="S.ways" /></div>
    <div class="pst-note warn"><Rich :t="S.limit" /></div>
    <p class="scaled"><Bi :t="UI.scaled.fastSoft" /></p>
  </section>
</template>

<style scoped>
.cmp { border-collapse: collapse; font-size: 0.86rem; width: 100%; font-variant-numeric: tabular-nums; }
.cmp th,
.cmp td { padding: 5px 12px 5px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.cmp thead th { border-top: 0; color: var(--ink-soft); }
.cmp tbody th { color: var(--ink-soft); font-weight: 600; }
.cmp .danger { color: var(--danger); font-weight: 700; }
.cmp .good { color: var(--accent); font-weight: 700; }
.pst-note.warn { background: color-mix(in srgb, var(--heat-out) 12%, transparent); }
</style>

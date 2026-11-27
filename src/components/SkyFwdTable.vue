<script setup lang="ts">
// 1.6-2 舞台下方：PiN 与肖特基导通时 N⁻ 里有什么，以及 STPS60SM200C 的正向压降（手册表 4）与示例肖特基的对照
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import { fillBi } from '../app/settings'
import { forwardSky } from '../engine/physics/schottky'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'

const note = fillBi(U.fwd.dsNote, { u: forwardSky(30).U.toFixed(2) })
</script>

<template>
  <div class="pst-grid even">
    <div class="pst-note"><Rich :t="U.fwd.noHole" /></div>
    <div>
      <h3 class="panel-title"><Bi :t="U.fwd.dsTitle" /></h3>
      <table class="tt">
        <thead>
          <tr><th v-for="(h, k) in U.fwd.dsHead" :key="k"><Bi :t="h" /></th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, k) in U.fwd.dsRows" :key="k">
            <td><Bi :t="r.c" /></td>
            <td>{{ r.typ }} V</td>
            <td>{{ r.max }} V</td>
          </tr>
        </tbody>
      </table>
      <p class="ds-note"><Bi :t="note" /></p>
    </div>
  </div>
</template>

<style scoped>
.tt { border-collapse: collapse; font-size: 0.82rem; width: 100%; font-variant-numeric: tabular-nums; }
.tt th,
.tt td { padding: 3px 8px 3px 0; text-align: left; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.tt thead th { border-top: 0; color: var(--ink-soft); }
.ds-note { margin: 6px 0 0; font-size: 0.84rem; color: var(--ink-soft); }
</style>

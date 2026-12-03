<script setup lang="ts">
// 2.6-2 为什么被取代：功率 BJT 与功率 MOSFET、IGBT 的定性对比（点一行看原因），以及它在后面几章里"留下的东西"
import { ref } from 'vue'
import Bi from './Bi.vue'
import { UI_SOA as US } from '../devices/power-bjt/sections/uiSoa'

const U = US.ret
const row = ref(0)
</script>

<template>
  <section class="stage panel">
    <table class="cmp">
      <thead>
        <tr><th v-for="(h, k) in U.head" :key="k"><Bi :t="h" /></th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, k) in U.rows" :key="k" :class="{ on: row === k }" tabindex="0" @click="row = k" @keydown.enter="row = k">
          <th><Bi :t="r.k" /></th>
          <td v-for="(v, j) in r.v" :key="j" :class="{ bjt: j === 0 }"><Bi :t="v" /></td>
        </tr>
      </tbody>
    </table>
    <p class="hint"><Bi :t="U.pick" /></p>
    <p class="pst-note"><b><Bi :t="U.rows[row].k" /></b>　<Bi :t="U.rows[row].why" /></p>

    <h3 class="panel-title"><Bi :t="U.left" /></h3>
    <div class="cards">
      <article class="card"><Bi :t="U.to3" /></article>
      <article class="card"><Bi :t="U.to5" /></article>
    </div>
  </section>
</template>

<style scoped>
.cmp { border-collapse: collapse; width: 100%; font-size: 0.86rem; }
.cmp th, .cmp td { padding: 8px 10px; text-align: left; vertical-align: top; border: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); }
.cmp thead th { color: var(--ink-soft); font-weight: 700; }
.cmp tbody tr { cursor: pointer; }
.cmp tbody tr.on { background: color-mix(in srgb, var(--accent) 12%, transparent); }
.cmp tbody tr:focus-visible { outline: 2px solid var(--accent); }
.cmp td.bjt { color: var(--heat-out); }
.hint { margin: 0; font-size: 0.78rem; color: var(--ink-soft); }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 760px) { .cards { grid-template-columns: minmax(0, 1fr); } }
.card { padding: 10px 12px; border-radius: 12px; border: 2px solid var(--accent); font-size: 0.86rem; line-height: 1.55; }
</style>

<script setup lang="ts">
// 1.5-4 分类与选用：三档二极管（普通整流、快恢复、超快恢复）的 t_rr、U_F、用途与手册例子，以及"看手册要看条件"
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import PinRefNote from './PinRefNote.vue'
import { CLASSES, UI_FAST } from '../devices/power-diode/sections/uiFast'
import { UI } from '../devices/power-diode/sections/ui'

const C = UI_FAST.cls
</script>

<template>
  <section class="stage panel">
    <PinRefNote />
    <h3 class="panel-title"><Bi :t="C.title" /></h3>
    <div class="cl-scroll">
      <table class="cl">
        <thead>
          <tr><th v-for="(h, k) in C.head" :key="k"><Bi :t="h" /></th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, k) in CLASSES" :key="k" :class="'c' + k">
            <th><Bi :t="r.type" /></th>
            <td><Rich :t="r.trr" /></td>
            <td><Rich :t="r.uf" /></td>
            <td><Rich :t="r.use" /></td>
            <td><Rich :t="r.ex" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="arrow-row">
      <span><Bi :t="{ zh: '越往下：关得越快（寿命越短）', en: 'Further down: faster (shorter lifetime)' }" /></span>
      <span><Bi :t="{ zh: '代价：U_F 越高', en: 'Price: higher U_F' }" /></span>
    </div>
    <div class="pst-note"><Rich :t="C.note" /></div>
    <p class="scaled"><Bi :t="UI.scaled.fastClasses" /></p>
  </section>
</template>

<style scoped>
.cl-scroll { overflow-x: auto; }
.cl { border-collapse: collapse; font-size: 0.88rem; width: 100%; min-width: 720px; }
.cl th,
.cl td { padding: 8px 12px 8px 0; text-align: left; vertical-align: top; border-top: 1px solid color-mix(in srgb, var(--ink) 12%, transparent); }
.cl thead th { border-top: 0; color: var(--ink-soft); }
.cl tbody th { white-space: nowrap; }
.cl tr.c0 th { color: var(--n-region); }
.cl tr.c1 th { color: var(--accent); }
.cl tr.c2 th { color: var(--hole); }
.arrow-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.82rem;
  color: var(--ink-soft);
  padding: 4px 8px;
  border-radius: 8px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 12%, transparent), color-mix(in srgb, var(--hole) 16%, transparent));
}
</style>

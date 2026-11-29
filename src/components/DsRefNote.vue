<script setup lang="ts">
// 1.8 各步顶部：本节用到的两份手册（官网链接与版本）
import Bi from './Bi.vue'
import { SICD, STTH } from '../devices/power-diode/dsData'
import { UI_DS as U } from '../devices/power-diode/sections/uiDs'

withDefaults(defineProps<{ sic?: boolean }>(), { sic: false })
</script>

<template>
  <aside class="refnote">
    <b class="rn-title"><Bi :t="U.refTitle" /></b>
    <p class="rn-line">
      <a :href="STTH.url" target="_blank" rel="noopener">{{ STTH.name }} {{ STTH.doc }}</a>
      <template v-if="sic">；<a :href="SICD.url" target="_blank" rel="noopener">{{ SICD.name }} {{ SICD.doc }}</a></template>
    </p>
    <p class="rn-line small"><Bi :t="U.refBody" /></p>
  </aside>
</template>

<style scoped>
.refnote {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 12px;
  border-radius: 10px;
  border-left: 4px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 7%, transparent);
  font-size: 0.82rem;
}
.rn-title { font-family: var(--font-display); font-size: 0.9rem; }
.rn-line { margin: 0; }
.small { color: var(--ink-soft); }
.refnote a { color: var(--accent); font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
</style>

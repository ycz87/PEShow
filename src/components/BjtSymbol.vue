<script setup lang="ts">
// NPN 晶体管的图形符号（GB/T 4728.5 / IEC 60617-05，不画外圆）：竖线是基极 B，两条斜线是集电极 C 与发射极 E，
// 发射极上的箭头朝外，指向发射极电流的方向。conducting 时点亮箭头并画沿 C → E 流动的电流点；
// pick 可点：点 B、C、E 时发出 pick 事件（2.2-1 用来点亮器件里对应的区），hl 高亮其中一个。
// pnp：画 PNP（箭头朝里，指向基极）
withDefaults(defineProps<{ conducting?: boolean; pick?: boolean; hl?: 'B' | 'C' | 'E' | null; pnp?: boolean }>(), { conducting: false, pick: false, hl: null, pnp: false })
const emit = defineEmits<{ pick: ['B' | 'C' | 'E'] }>()
const TERMS = [
  { k: 'B' as const, x: 14, y: 70, tx: 14, ty: 56 },
  { k: 'C' as const, x: 118, y: 10, tx: 140, ty: 16 },
  { k: 'E' as const, x: 118, y: 130, tx: 140, ty: 132 },
]
</script>

<template>
  <svg class="bjt-symbol" viewBox="0 0 160 140" role="img" :aria-label="pnp ? 'PNP 晶体管符号 B C E' : 'NPN 晶体管符号 B C E'">
    <g fill="none" stroke="var(--ink)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 70 H62" :class="{ hl: hl === 'B' }" />
      <path d="M62 38 V102" stroke-width="5" :class="{ hl: hl === 'B' }" />
      <path d="M62 54 L118 26 V10" :class="{ hl: hl === 'C' }" />
      <path d="M62 86 L118 114 V130" :class="{ hl: hl === 'E' }" />
    </g>
    <!-- 发射极箭头：在斜线上，NPN 指向外、PNP 指向里 -->
    <path v-if="pnp" d="M95.6 102.8 L104.1 113.8 L109.5 103 Z" class="arrow" :class="{ on: conducting, hl: hl === 'E' }" />
    <path v-else d="M106.8 108.4 L92.9 108.2 L98.3 97.4 Z" class="arrow" :class="{ on: conducting, hl: hl === 'E' }" />
    <circle v-for="t in TERMS" :key="t.k" :cx="t.x" :cy="t.y" r="4.5" fill="var(--ink)" />
    <g v-for="t in TERMS" :key="'t' + t.k" class="term" :class="{ pick, hl: hl === t.k }" @click="pick && emit('pick', t.k)">
      <circle v-if="pick" :cx="t.tx" :cy="t.ty - 6" r="14" class="hit" />
      <text :x="t.tx" :y="t.ty" text-anchor="middle">{{ t.k }}</text>
    </g>
    <!-- 导通时的电流点：从集电极经基区流到发射极 -->
    <g v-if="conducting" class="flow">
      <circle v-for="i in 4" :key="i" r="3.4">
        <animateMotion :begin="`${(i - 1) * 0.4}s`" dur="1.6s" repeatCount="indefinite" path="M118 10 V26 L62 54 V86 L118 114 V130" />
      </circle>
    </g>
  </svg>
</template>

<style scoped>
.bjt-symbol {
  width: 100%;
  max-width: 170px;
  display: block;
  margin: 0 auto;
  overflow: visible;
}
.hl { stroke: var(--accent); }
.arrow { fill: var(--ink); transition: fill 0.3s; }
.arrow.on, .arrow.hl { fill: var(--accent); }
.term text {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 17px;
  fill: var(--ink);
}
.term.hl text { fill: var(--accent); }
.term.pick { cursor: pointer; }
.term .hit { fill: color-mix(in srgb, var(--accent) 16%, transparent); stroke: var(--accent); stroke-width: 1.5; }
.term.hl .hit { fill: color-mix(in srgb, var(--accent) 40%, transparent); }
.flow circle { fill: var(--field); }
@media (prefers-reduced-motion: reduce) {
  .flow { display: none; }
}
</style>

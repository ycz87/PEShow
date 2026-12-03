<script setup lang="ts">
// 2.2-3 封装：四种常见封装的卡通简图（只表现外形特征，不按比例），点一种看说明；
// 每张图都标出哪一部分接集电极（芯片背面焊在金属底板上）
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { UI_PKG as U, type BjtPkg } from '../devices/power-bjt/sections/uiIntro'

const KINDS: BjtPkg[] = ['to220', 'to3', 'to247', 'module']
const sel = ref<BjtPkg>('to220')
const info = computed(() => U.items[sel.value])
</script>

<template>
  <section class="stage panel">
    <ul class="tiles" role="list">
      <li v-for="k in KINDS" :key="k">
        <button class="tile" :class="{ on: sel === k }" :aria-pressed="sel === k" @click="sel = k">
          <svg viewBox="0 0 160 110" class="pk" aria-hidden="true">
            <!-- TO-220：塑封体 + 带孔的金属散热片（集电极）+ 三根引脚 B C E -->
            <g v-if="k === 'to220'">
              <path d="M52 8 H108 V40 H52 Z" class="tab" />
              <circle cx="80" cy="22" r="6" class="hole" />
              <rect x="52" y="38" width="56" height="34" rx="3" class="plastic" />
              <rect v-for="(x, i) in [62, 77, 92]" :key="i" :x="x" y="72" width="6" height="30" class="pin" />
              <text x="65" y="108" class="pl">B</text><text x="80" y="108" class="pl c">C</text><text x="95" y="108" class="pl">E</text>
            </g>
            <!-- TO-3：菱形金属底座（集电极）+ 圆顶 + 两根引脚 -->
            <g v-else-if="k === 'to3'">
              <path d="M14 56 Q14 34 40 32 L120 32 Q146 34 146 56 Q146 78 120 80 L40 80 Q14 78 14 56 Z" class="tab" />
              <circle cx="28" cy="56" r="5" class="hole" /><circle cx="132" cy="56" r="5" class="hole" />
              <ellipse cx="80" cy="56" rx="34" ry="22" class="can" />
              <text x="80" y="60" text-anchor="middle" class="pl c">C</text>
              <text x="80" y="100" text-anchor="middle" class="pl">B、E ↓</text>
            </g>
            <!-- TO-247 / TO-3P：更大的塑封体 + 金属背板 -->
            <g v-else-if="k === 'to247'">
              <path d="M44 6 H116 V30 H44 Z" class="tab" />
              <circle cx="80" cy="17" r="6" class="hole" />
              <rect x="44" y="28" width="72" height="44" rx="4" class="plastic" />
              <rect v-for="(x, i) in [58, 77, 96]" :key="i" :x="x" y="72" width="7" height="30" class="pin" />
              <text x="61" y="108" class="pl">B</text><text x="80" y="108" class="pl c">C</text><text x="99" y="108" class="pl">E</text>
            </g>
            <!-- 模块：绝缘底板 + 塑料外壳 + 顶部的螺钉端子 -->
            <g v-else>
              <rect x="8" y="70" width="144" height="12" rx="2" class="tab" />
              <rect x="18" y="34" width="124" height="38" rx="4" class="plastic" />
              <rect v-for="(x, i) in [32, 72, 112]" :key="i" :x="x" y="24" width="16" height="12" rx="2" class="pin" />
              <rect v-for="(x, i) in [60, 98]" :key="'g' + i" :x="x" y="28" width="6" height="8" class="pin" />
              <text x="80" y="58" text-anchor="middle" class="pl">2 × Darlington</text>
            </g>
          </svg>
          <b><Bi :t="U.items[k].name" /></b>
        </button>
      </li>
    </ul>

    <div class="pst-note info">
      <b><Bi :t="info.name" /></b>
      <p><Bi :t="info.text" /></p>
      <p class="c-note"><Bi :t="info.c" /></p>
    </div>
    <p class="pst-state warn"><Bi :t="U.warn" /></p>
    <p class="scaled"><Bi :t="U.scaled" /></p>
  </section>
</template>

<style scoped>
.tiles { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 760px) { .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.tile {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border-radius: 14px;
  border: 1.5px solid color-mix(in srgb, var(--ink) 18%, transparent);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tile.on { border: 2.5px solid var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); }
.pk { width: 100%; max-width: 160px; height: auto; }
.tab { fill: #b9c2d0; stroke: var(--line); stroke-width: 1.5; }
.can { fill: #d6dbe4; stroke: var(--line); stroke-width: 1.5; }
.hole { fill: var(--surface); stroke: var(--line); stroke-width: 1.2; }
.plastic { fill: #3a3d48; stroke: var(--line); stroke-width: 1.5; }
.pin { fill: #c9a25a; stroke: var(--line); stroke-width: 1; }
.pl { font-family: var(--font-display); font-weight: 800; font-size: 10px; fill: var(--ink); text-anchor: middle; }
.pl.c { fill: var(--accent); font-size: 12px; }
.info p { margin: 4px 0 0; }
.info b { font-family: var(--font-display); }
.c-note { color: var(--accent); }
</style>

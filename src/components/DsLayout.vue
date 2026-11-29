<script setup lang="ts">
// 1.8-1 数据手册长什么样：按 STTH3012 手册的结构重排的几页版面，区块按颜色标出对应 1.3 / 1.4 / 1.8；
// 点一块，右边说明它用来做什么，并可跳回讲过它的那一步
import { computed, nextTick, ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import DsRefNote from './DsRefNote.vue'
import { CHAPTER } from '../devices/power-diode/sections'
import { DS_BLOCKS, UI_DS } from '../devices/power-diode/sections/uiDs'
import { UI } from '../devices/power-diode/sections/ui'

const emit = defineEmits<{ go: [sec: number, step: number] }>()
const L = UI_DS.layout

/** 各页放哪几块（按手册的页序：第 1 页首页、第 2–3 页表格、第 4–5 页曲线、第 6 页起封装） */
const PAGES = [
  { no: '1', keys: ['front'] },
  { no: '2–3', keys: ['abs', 'thermal', 'static', 'dynamic'] },
  { no: '4–5', keys: ['curves'] },
  { no: '6–14', keys: ['pkg'] },
]
const byKey = Object.fromEntries(DS_BLOCKS.map((b) => [b.key, b]))
const pick = ref('abs')
const cur = computed(() => byKey[pick.value])

/** 跳回某一步；本组件随之卸载，焦点交给目标步骤在导航条上的按钮（键盘、读屏用户不丢位置） */
function jump(sec: string, step: number) {
  emit('go', CHAPTER.sections.findIndex((s) => s.id === sec), step)
  void nextTick(() => {
    const el = document.querySelector<HTMLElement>('[aria-current="step"]')
    el?.focus()
    el?.scrollIntoView({ block: 'nearest' })
  })
}
</script>

<template>
  <section class="stage panel ds-layout">
    <DsRefNote />
    <div class="top">
      <h3 class="panel-title"><Bi :t="L.title" /></h3>
      <ul class="legend">
        <li v-for="g in L.legend" :key="g.tone"><i class="sw" :class="g.tone" /><Bi :t="g.t" /></li>
      </ul>
    </div>
    <div class="pages">
      <div v-for="p in PAGES" :key="p.no" class="page">
        <div class="page-head">STTH3012 · p.{{ p.no }}</div>
        <button
          v-for="k in p.keys"
          :key="k"
          class="blk"
          :class="[byKey[k].tone, { on: pick === k }]"
          :aria-pressed="pick === k"
          @click="pick = k"
        >
          <b><Bi :t="byKey[k].name" /></b>
          <span v-for="(ln, j) in byKey[k].lines.slice(0, 2)" :key="j" class="ln">{{ ln }}</span>
          <i class="bars"><i /><i /></i>
        </button>
      </div>
    </div>
    <p class="hint"><Bi :t="L.pages" /> · <Bi :t="L.pick" /></p>
    <div class="card" :class="cur.tone">
      <div>
        <b class="card-t"><Bi :t="cur.name" /></b>
        <ul class="rows">
          <li v-for="(ln, j) in cur.lines" :key="j">{{ ln }}</li>
        </ul>
      </div>
      <div class="card-r">
        <Rich :t="cur.role" />
        <div class="links">
          <span class="rv"><Bi :t="L.review" /></span>
          <button v-for="(l, j) in cur.links" :key="j" class="go" @click="jump(l.sec, l.step)">
            <Bi :t="l.label" /> →
          </button>
        </div>
      </div>
    </div>
    <div class="pst-note"><Rich :t="L.order" /></div>
    <p class="scaled"><Bi :t="UI.scaled.dsLayout" /></p>
  </section>
</template>

<style scoped>
.ds-layout { display: flex; flex-direction: column; gap: 10px; }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 14px; }
.top .panel-title { margin: 0; }
.legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 0.78rem; color: var(--ink-soft); }
.legend li { display: inline-flex; align-items: center; gap: 5px; }
.sw { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }
.pages { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.page {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  min-height: 220px;
  border-radius: 6px;
  background: var(--surface, #fff);
  border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
  box-shadow: 0 2px 6px color-mix(in srgb, var(--ink) 10%, transparent);
}
.page-head { font-size: 0.68rem; font-weight: 700; color: var(--ink-soft); border-bottom: 2px solid var(--accent); padding-bottom: 2px; }
.blk {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  flex: 1 1 auto;
  padding: 6px 7px;
  border-radius: 6px;
  border: 2px solid transparent;
  color: var(--ink);
  font: inherit;
  font-size: 0.72rem;
  text-align: left;
  cursor: pointer;
}
.blk b { font-size: 0.78rem; line-height: 1.25; }
.blk .ln { color: var(--ink-soft); font-size: 0.68rem; line-height: 1.3; overflow-wrap: anywhere; }
.blk .bars { display: flex; flex-direction: column; gap: 3px; width: 100%; margin-top: auto; padding-top: 4px; }
.blk .bars i { display: block; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--ink) 12%, transparent); }
.blk .bars i:last-child { width: 60%; }
.blk.on { border-color: var(--ink); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 35%, transparent); }
.static { background: color-mix(in srgb, var(--n-region) 22%, transparent); }
.dynamic { background: color-mix(in srgb, var(--hole) 20%, transparent); }
.thermal { background: color-mix(in srgb, var(--potential) 26%, transparent); }
.other { background: color-mix(in srgb, var(--ink) 8%, transparent); }
.card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 18px; padding: 10px 14px; border-radius: 12px; font-size: 0.86rem; }
.card-r { display: flex; flex-direction: column; gap: 6px; }
.card-t { font-family: var(--font-display); font-size: 1rem; }
.rows { margin: 0; padding-left: 1.1em; font-size: 0.8rem; font-variant-numeric: tabular-nums; }
.links { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.rv { font-size: 0.78rem; color: var(--ink-soft); }
.go {
  padding: 3px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--accent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--ink);
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
}
.go:hover { background: color-mix(in srgb, var(--accent) 25%, transparent); }
.hint { margin: 0; font-size: 0.78rem; color: var(--ink-soft); }
@media (max-width: 700px) {
  .pages { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .card { grid-template-columns: minmax(0, 1fr); }
}
</style>

<script setup lang="ts" generic="K extends string">
// 两张（或几张）大标签卡（1.1-2 的两种考验、1.6-4 的两个代价、1.8-2 的三个要点）：没看过的卡闪动并带"还没看"角标，提醒别漏掉。
// 键盘按 W3C ARIA 的 Tabs 模式：左右键（Home / End）在卡之间移动并选中，空格、回车选中；这些键不再冒泡到章节的翻页快捷键。
// panel 是标签面板（role="tabpanel"）的 id：两张卡共用一个面板（1.1-2 两种考验共用同一组粒子舞台，不能拆成两份），
// 所以只有选中的那张标签带 aria-controls 指向它，未选中的不带（aria-controls 对 tab 不是必需的，不留指向不存在元素的引用）
import { reactive, ref, watch } from 'vue'
import Bi from './Bi.vue'
import { tx, type BiText } from '../app/settings'

export interface TestTab<K extends string> {
  key: K
  tag: BiText
  title: BiText
  sub: BiText
}

const props = defineProps<{ tabs: TestTab<K>[]; label: BiText; fresh: BiText; panel: string }>()
const model = defineModel<K>({ required: true })
/** 各卡看过没有（当前这张算看过） */
const seen = reactive<Record<string, boolean>>({ [model.value]: true })
watch(model, (k) => (seen[k] = true))
/** 把焦点交给某张标签（键盘用户点了面板里的"看另一项"之后） */
function focusTab(key: K) {
  btns.value[props.tabs.findIndex((t) => t.key === key)]?.focus()
}
defineExpose({ seen, focusTab })

const btns = ref<HTMLButtonElement[]>([])
function onKey(e: KeyboardEvent, k: number) {
  const n = props.tabs.length
  const to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: n - 1 }[e.key]
  if (to !== undefined) {
    const j = (to + n) % n
    model.value = props.tabs[j].key
    btns.value[j]?.focus()
  } else if (e.key === ' ' || e.key === 'Enter') model.value = props.tabs[k].key
  else return
  e.preventDefault()
  e.stopPropagation()
}
</script>

<template>
  <div class="tests" role="tablist" :aria-label="tx(label)">
    <button
      v-for="(t, k) in tabs"
      :id="`${panel}-tab-${t.key}`"
      :key="t.key"
      ref="btns"
      role="tab"
      :aria-controls="model === t.key ? panel : undefined"
      :tabindex="model === t.key ? 0 : -1"
      class="test"
      :class="{ on: model === t.key, fresh: !seen[t.key] }"
      :aria-selected="model === t.key"
      @click="model = t.key"
      @keydown="onKey($event, k)"
    >
      <span class="test-tag"><Bi :t="t.tag" /></span>
      <b class="test-title"><Bi :t="t.title" /></b>
      <small><Bi :t="t.sub" /></small>
      <i v-if="!seen[t.key]" class="new"><Bi :t="fresh" /></i>
    </button>
  </div>
</template>

<style scoped>
.tests {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 10px;
}
.test {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 14px;
  border-radius: 14px;
  border: 2.5px solid color-mix(in srgb, var(--ink) 25%, transparent);
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  font: inherit;
}
.test-tag {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--ink-soft);
}
.test-title {
  font-family: var(--font-display);
  font-size: 1.2rem;
  line-height: 1.2;
}
.test small { font-size: 0.78rem; color: var(--ink-soft); }
.test.on {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 18%, transparent);
}
.test.on .test-tag { color: var(--accent); }
.test.fresh { animation: fresh 1.2s ease-in-out infinite; }
@keyframes fresh { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent) 45%, transparent); } }
.test .new {
  position: absolute;
  top: -9px;
  right: 10px;
  padding: 0 0.6em;
  border-radius: 999px;
  font-style: normal;
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1.6;
  color: #fff;
  background: var(--danger);
}
@media (max-width: 560px) {
  .tests { grid-auto-flow: row; grid-template-columns: minmax(0, 1fr); }
}
</style>

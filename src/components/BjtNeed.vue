<script setup lang="ts">
// 2.1-1 需要一个可控的开关：左边是"用小功率的控制信号接通、断开大功率负载"的示意电路（开关每 1.6 s 通断一次），
// 下面是对开关的几点要求；右边是电力电子器件按控制能力的三类
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { UI_NEED as U } from '../devices/power-bjt/sections/uiIntro'

const on = ref(true)
let timer = 0
onMounted(() => (timer = window.setInterval(() => (on.value = !on.value), 1600)))
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section class="stage panel">
    <div class="pst-grid">
      <figure class="chart sp">
        <h3 class="panel-title"><Bi :t="U.title" /></h3>
        <svg viewBox="0 0 460 250" class="plot" role="img" :aria-label="tx(U.title)">
          <!-- 主电路：电源 → 负载 → 开关 → 回到电源 -->
          <path d="M60 118 V50 H330 V105 M330 175 V215 H60 V134" class="wire" />
          <path d="M44 120 H76 M52 132 H68" class="battery" />
          <text x="30" y="124" text-anchor="end" class="lbl">U</text>
          <text x="30" y="142" text-anchor="end" class="sm">125 V</text>
          <rect x="170" y="38" width="70" height="24" rx="4" class="load" :class="{ on }" />
          <text x="205" y="30" text-anchor="middle" class="lbl">{{ tx(U.load) }}</text>
          <!-- 可控开关：方框 + 控制端 -->
          <rect x="300" y="105" width="60" height="70" rx="10" class="swbox" :class="{ on }" />
          <text x="330" y="138" text-anchor="middle" class="lbl">?</text>
          <text x="330" y="158" text-anchor="middle" class="sm">{{ on ? tx(U.on) : tx(U.off) }}</text>
          <path d="M300 140 H250" class="wire ctl" />
          <circle cx="232" cy="140" r="16" class="src" />
          <path d="M224 145 L229 135 L234 145 L239 135" class="pulse" />
          <text x="232" y="176" text-anchor="middle" class="sm ctl-t">{{ tx(U.ctl) }}</text>
          <!-- 电流点 -->
          <g v-if="on" class="flow">
            <circle v-for="i in 6" :key="i" r="3.6">
              <animateMotion :begin="`${(i - 1) * 0.35}s`" dur="2.1s" repeatCount="indefinite" path="M60 50 H330 V215 H60 Z" />
            </circle>
          </g>
          <text x="400" y="80" class="sm big" :class="{ dim: !on }">I ≈ 5 A</text>
          <text x="400" y="98" class="sm" :class="{ dim: !on }">P ≈ 600 W</text>
          <text x="232" y="200" text-anchor="middle" class="sm ctl-t">≈ 1 W</text>
        </svg>
        <p class="pst-note"><Bi :t="U.ratio" /></p>
      </figure>
      <div class="pst-side">
        <h3 class="panel-title"><Bi :t="U.wants" /></h3>
        <ol class="wants">
          <li v-for="(w, k) in U.list" :key="k"><Bi :t="w" /></li>
        </ol>
      </div>
    </div>

    <h3 class="panel-title"><Bi :t="U.classTitle" /></h3>
    <div class="classes">
      <article v-for="c in U.classes" :key="c.key" class="cls" :class="[c.key, { here: c.key === 'full' }]">
        <b class="cls-name"><Bi :t="c.name" /></b>
        <span class="cls-what"><Bi :t="c.what" /></span>
        <span class="cls-who"><Bi :t="c.who" /></span>
      </article>
    </div>
    <p class="scaled"><Bi :t="U.note" /></p>
  </section>
</template>

<style scoped>
.wire { fill: none; stroke: var(--ink-soft); stroke-width: 2.6; stroke-linejoin: round; }
.wire.ctl { stroke: var(--accent); stroke-dasharray: 5 4; }
.battery { stroke: var(--ink); stroke-width: 3; }
.lbl { font-family: var(--font-display); font-weight: 700; font-size: 14px; fill: var(--ink); }
.sm { font-size: 11px; fill: var(--ink-soft); }
.sm.big { font-family: var(--font-display); font-size: 15px; font-weight: 700; fill: var(--accent); }
.sm.dim { opacity: 0.3; }
.ctl-t { fill: var(--accent); }
.load { fill: color-mix(in srgb, var(--ink) 8%, transparent); stroke: var(--ink); stroke-width: 2; transition: fill 0.3s; }
.load.on { fill: color-mix(in srgb, var(--heat-out) 55%, transparent); }
.swbox { fill: color-mix(in srgb, var(--ink) 6%, transparent); stroke: var(--ink); stroke-width: 2.4; transition: fill 0.3s; }
.swbox.on { fill: color-mix(in srgb, var(--accent) 30%, transparent); }
.src { fill: none; stroke: var(--accent); stroke-width: 2; }
.pulse { fill: none; stroke: var(--accent); stroke-width: 2; }
.flow circle { fill: var(--electron); }
.wants { margin: 0; padding-left: 1.3em; display: flex; flex-direction: column; gap: 6px; font-size: 0.88rem; }
.classes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
@media (max-width: 760px) { .classes { grid-template-columns: minmax(0, 1fr); } }
.cls {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1.5px solid color-mix(in srgb, var(--ink) 18%, transparent);
  font-size: 0.85rem;
}
.cls.here { border: 2.5px solid var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); }
.cls-name { font-family: var(--font-display); font-size: 1.02rem; }
.cls-who { color: var(--ink-soft); }
</style>

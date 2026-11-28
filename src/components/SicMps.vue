<script setup lang="ts">
// 1.7-4 ② MPS（合并 PiN 肖特基）的剖面示意：肖特基金属下面嵌一排 P⁺ 岛。三种状态：
//  - rev：反偏，各 P⁺ 岛的耗尽层连成一片，把肖特基界面遮在较低的电场里
//  - on：正常导通，电子从 P⁺ 岛之间的肖特基区域流过
//  - surge：浪涌，P⁺ 岛也向 N⁻ 注入空穴（局部电导调制）
// 载流子的点沿路径移动（SVG animateMotion），只表示定性的流向
import { ref } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import { tx } from '../app/settings'
import { UI_SIC as U } from '../devices/power-diode/sections/uiSic'

type Mode = 'rev' | 'on' | 'surge'
const mode = ref<Mode>('on')
const MODES = ['rev', 'on', 'surge'] as const
const M = U.temp.mps

const W = 520
const H = 260
const MT = 34
const MB = 62
const NB = 214
const ISL = [70, 190, 310, 430].map((cx) => ({ x: cx - 28, w: 56, h: 30 }))
/** 电子路径：从 N⁺ 往上，穿过岛之间的缝，进入金属（电流从金属流向 N⁺，电子反过来） */
const GAPS = [130, 250, 370]
const ePaths = GAPS.flatMap((g) => [-14, 14].map((dx) => `M${g + dx} ${NB + 30} L${g + dx} ${MB - 2}`))
/** 空穴路径：浪涌时从 P⁺ 岛底部往下注入 N⁻ */
const hPaths = ISL.flatMap((s) => [-12, 12].map((dx) => `M${s.x + s.w / 2 + dx} ${MB + s.h} L${s.x + s.w / 2 + dx * 2.2} ${NB - 6}`))
</script>

<template>
  <div class="mps">
    <div class="seg-row" role="radiogroup" :aria-label="tx(U.temp.partMps)">
      <button v-for="k in MODES" :key="k" class="mps-btn" :class="{ on: mode === k }" role="radio" :aria-checked="mode === k" @click="mode = k">
        <Bi :t="M.modes[k]" />
      </button>
    </div>
    <svg class="mps-svg" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="tx(U.temp.partMps)">
      <rect class="metal" x="10" :y="MT" :width="W - 20" :height="MB - MT" />
      <text class="lbl inv" x="20" :y="MT + 18">{{ tx(M.metal) }}</text>
      <rect class="nm" x="10" :y="MB" :width="W - 20" :height="NB - MB" />
      <rect class="np" x="10" :y="NB" :width="W - 20" :height="H - 10 - NB" />
      <text class="lbl" :x="W - 20" :y="NB - 10" text-anchor="end">{{ tx(M.nminus) }}</text>
      <text class="lbl inv" :x="W - 20" :y="H - 18" text-anchor="end">{{ tx(M.nplus) }}</text>

      <!-- 反偏：各岛的耗尽层（越过缝连成一片）与金属下面的耗尽层 -->
      <g v-if="mode === 'rev'" class="depl">
        <rect x="10" :y="MB" :width="W - 20" height="78" rx="4" />
        <text class="lbl" x="20" :y="MB + 94">{{ tx(M.depl) }}</text>
        <text class="lbl em" :x="W / 2" :y="MB + 120" text-anchor="middle">{{ tx(M.shield) }}</text>
      </g>

      <g v-for="(s, k) in ISL" :key="k">
        <rect class="pp" :x="s.x" :y="MB" :width="s.w" :height="s.h" rx="6" />
        <text class="lbl inv small" :x="s.x + s.w / 2" :y="MB + 19" text-anchor="middle">P⁺</text>
      </g>
      <text class="lbl" :x="ISL[0].x" :y="MB + ISL[0].h + 14">{{ tx(M.pplus) }}</text>

      <!-- 导通、浪涌：电子从 N⁺ 往上，经岛之间的肖特基区域进入金属 -->
      <g v-if="mode !== 'rev'" class="flow e">
        <g v-for="(p, k) in ePaths" :key="`e${k}`">
          <path :d="p" class="track" />
          <circle v-for="j in 3" :key="j" r="4.5">
            <animateMotion :dur="mode === 'surge' ? '1.1s' : '2.2s'" repeatCount="indefinite" :begin="`${-((j - 1) * (mode === 'surge' ? 1.1 : 2.2)) / 3 - k * 0.17}s`" :path="p" />
          </circle>
        </g>
      </g>
      <!-- 浪涌：P⁺ 岛向 N⁻ 注入空穴 -->
      <g v-if="mode === 'surge'" class="flow h">
        <g v-for="(p, k) in hPaths" :key="`h${k}`">
          <path :d="p" class="track" />
          <circle v-for="j in 3" :key="j" r="4.5">
            <animateMotion dur="1.6s" repeatCount="indefinite" :begin="`${-((j - 1) * 1.6) / 3 - k * 0.11}s`" :path="p" />
          </circle>
        </g>
      </g>
    </svg>
    <div class="pst-note"><Rich :t="M.say[mode]" /></div>
    <p class="vendor"><Bi :t="M.vendor" /></p>
    <p class="scaled"><Bi :t="M.scaled" /></p>
  </div>
</template>

<style scoped>
.mps { display: flex; flex-direction: column; gap: 8px; }
.seg-row { display: flex; gap: 6px; flex-wrap: wrap; }
.mps-btn {
  padding: 0.35em 1em;
  border-radius: 999px;
  border: 2px solid color-mix(in srgb, var(--ink) 25%, transparent);
  background: transparent;
  color: var(--ink);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.mps-btn.on { border-color: var(--accent); background: var(--accent); color: #fff; }
.mps-svg { display: block; width: 100%; max-width: 620px; height: auto; font-size: 12px; }
.metal { fill: color-mix(in srgb, var(--ink) 55%, #9aa4b1); }
.nm { fill: color-mix(in srgb, var(--electron) 12%, transparent); }
.np { fill: color-mix(in srgb, var(--electron) 40%, transparent); }
.pp { fill: var(--hole); }
.depl rect { fill: color-mix(in srgb, var(--field) 18%, transparent); stroke: var(--field); stroke-dasharray: 5 4; }
.lbl { fill: var(--ink); font-weight: 700; }
.lbl.inv { fill: #fff; }
.lbl.small { font-size: 11px; }
.lbl.em { fill: var(--field); }
.track { fill: none; stroke: var(--ink); stroke-opacity: 0.12; stroke-width: 2; stroke-dasharray: 3 4; }
.flow.e circle { fill: var(--electron); }
.flow.h circle { fill: var(--hole); stroke: #fff; stroke-width: 1.2; }
.vendor { margin: 0; font-size: 0.82rem; color: var(--ink-soft); }
</style>

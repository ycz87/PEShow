<script setup lang="ts">
// 2.2-2 剖面与叉指：
//  - 剖面：左边是整片芯片的纵向全貌（真实比例，正面在上），右边放大正面 90 µm：发射极条（N⁺）与基极接触交错，
//    下面是基区、N⁻。可切换"小电流 / 开通 / 关断"看发射极电流集边：电子注入集中在发射极条的边缘或中间（示意）。
//  - 俯视：发射极与基极的叉指（梳状）排布与两个焊盘（示意）
// 厚度见 BJT_LAYERS；文字在 sections/uiIntro.ts
import { computed, ref } from 'vue'
import Bi from './Bi.vue'
import { tx } from '../app/settings'
import { UI_SEC as U, type CrowdMode } from '../devices/power-bjt/sections/uiIntro'
import { BJT_LAYERS as Lr } from '../devices/power-bjt/structure'

const view = ref<'section' | 'top'>('section')
const crowd = ref<CrowdMode>('low')

// ── 全貌：真实比例 ──
const FULL_TOP = 30
const FULL_PX = 300 / Lr.total
const fy = (um: number) => FULL_TOP + um * FULL_PX
const fullLayers = [
  { id: 'eb', y0: 0, y1: Lr.base, cls: 'p' },
  { id: 'nm', y0: Lr.base, y1: Lr.base + Lr.nm, cls: 'n light' },
  { id: 'sub', y0: Lr.base + Lr.nm, y1: Lr.total, cls: 'n heavy' },
]

// ── 放大：正面 ZOOM µm，2 px/µm ──
const ZOOM = 90
const S = 2.2
const ZX0 = 210
const ZY0 = 40
const zx = (um: number) => ZX0 + um * S
const zy = (um: number) => ZY0 + um * S
const BASES = [0, 68, 136, 204]
const EMITS = [20, 88, 156]
const EW = 40
const BW = 14
const ZW = 218

/** 发射极条下面注入电流的分布（示意）：小电流均匀；开通时集中在靠基极的边缘；关断时集中在中间 */
function density(u: number) {
  const k = 2.2
  if (crowd.value === 'on') return Math.cosh(k * u) / Math.cosh(k)
  if (crowd.value === 'off') return 1 / Math.cosh(k * u)
  return 0.55
}
const arrows = computed(() => {
  const list: { x: number; w: number }[] = []
  for (const e of EMITS) {
    for (let k = 0; k < 7; k++) {
      const u = -1 + (2 * (k + 0.5)) / 7
      list.push({ x: e + EW / 2 + (u * EW) / 2, w: 1 + 5.5 * density(u) })
    }
  }
  return list
})
/** 基区里的横向基极电流（空穴）：开通时从基极接触流向发射极下面，关断时反过来被抽出 */
const lateral = computed(() => {
  if (crowd.value === 'low') return []
  const dir = crowd.value === 'on' ? 1 : -1
  const list: { x1: number; x2: number }[] = []
  for (const e of EMITS) {
    const l = e - 3
    const r = e + EW + 3
    list.push(dir > 0 ? { x1: l - 4, x2: l + 12 } : { x1: l + 12, x2: l - 4 })
    list.push(dir > 0 ? { x1: r + 4, x2: r - 12 } : { x1: r - 12, x2: r + 4 })
  }
  return list
})

// ── 俯视（示意）──
const FINGERS = 5
</script>

<template>
  <section class="stage panel">
    <div class="seg" role="group" :aria-label="tx(U.viewLabel)">
      <button :aria-pressed="view === 'section'" @click="view = 'section'"><Bi :t="U.views.section" /></button>
      <button :aria-pressed="view === 'top'" @click="view = 'top'"><Bi :t="U.views.top" /></button>
    </div>

    <svg v-if="view === 'section'" class="sec" viewBox="0 0 720 380" role="img" :aria-label="tx(U.views.section)">
      <!-- 全貌 -->
      <text x="70" y="18" text-anchor="middle" class="head">{{ tx(U.full) }}</text>
      <rect x="40" :y="fy(0) - 4" width="60" height="4" class="metal" />
      <rect v-for="l in fullLayers" :key="l.id" x="40" :y="fy(l.y0)" width="60" :height="(l.y1 - l.y0) * FULL_PX" class="layer" :class="l.cls" />
      <rect x="40" :y="fy(0)" width="60" :height="Lr.emitter * FULL_PX" class="layer n heavy" />
      <rect x="40" :y="fy(Lr.total)" width="60" height="4" class="metal" />
      <text x="108" :y="fy(Lr.base / 2) + 4" class="dim">E、B {{ Lr.base }} µm</text>
      <text x="108" :y="fy(Lr.base + Lr.nm / 2) + 4" class="dim">N⁻ {{ Lr.nm }} µm</text>
      <text x="108" :y="fy(Lr.base + Lr.nm + Lr.sub / 2) + 4" class="dim">N⁺ {{ Lr.sub }} µm</text>
      <text x="108" :y="fy(Lr.total) + 18" class="dim">C</text>
      <path :d="`M36 ${fy(0)} H30 V${fy(ZOOM)} H36`" class="brk" />
      <path :d="`M100 ${fy(0)} L${ZX0 - 6} ${zy(0)} M100 ${fy(ZOOM)} L${ZX0 - 6} ${zy(ZOOM)}`" class="zoomline" />

      <!-- 放大的正面 -->
      <text :x="zx(ZW / 2)" y="18" text-anchor="middle" class="head">{{ tx(U.zoom) }}</text>
      <rect :x="zx(0)" :y="zy(0)" :width="ZW * S" :height="Lr.base * S" class="layer p" />
      <rect :x="zx(0)" :y="zy(Lr.base)" :width="ZW * S" :height="(Math.min(ZOOM, Lr.base + Lr.nm) - Lr.base) * S" class="layer n light" />
      <!-- N⁻ 在 18 + 60 = 78 µm 处结束，下面是 N⁺ 衬底 -->
      <rect v-if="Lr.base + Lr.nm < ZOOM" :x="zx(0)" :y="zy(Lr.base + Lr.nm)" :width="ZW * S" :height="(ZOOM - Lr.base - Lr.nm) * S" class="layer n heavy" />
      <rect v-for="e in EMITS" :key="'e' + e" :x="zx(e)" :y="zy(0)" :width="EW * S" :height="Lr.emitter * S" class="layer n heavy" rx="6" />
      <!-- 金属：发射极在 N⁺ 上，基极在基区上 -->
      <g v-for="e in EMITS" :key="'me' + e">
        <rect :x="zx(e + 4)" :y="zy(0) - 9" :width="(EW - 8) * S" height="9" class="metal" />
        <text :x="zx(e + EW / 2)" :y="zy(0) - 13" text-anchor="middle" class="tl e">E</text>
      </g>
      <g v-for="b in BASES" :key="'mb' + b">
        <rect :x="zx(b)" :y="zy(0) - 9" :width="BW * S" height="9" class="metal" />
        <text :x="zx(b + BW / 2)" :y="zy(0) - 13" text-anchor="middle" class="tl b">B</text>
      </g>
      <!-- 发射极电流（电子向下注入），粗细表示电流密度（示意） -->
      <g class="inj">
        <path v-for="(a, k) in arrows" :key="'a' + k" :d="`M${zx(a.x)} ${zy(Lr.emitter) + 4} V${zy(Lr.base + 24)}`" :style="{ strokeWidth: `${a.w}px` }" />
      </g>
      <!-- 基区里的横向基极电流 -->
      <g class="lat">
        <path v-for="(a, k) in lateral" :key="'l' + k" :d="`M${zx(a.x1)} ${zy(Lr.emitter + 5)} H${zx(a.x2)}`" marker-end="url(#bjt-lat)" />
      </g>
      <defs>
        <marker id="bjt-lat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" class="lat-h" /></marker>
      </defs>
      <text :x="zx(ZW) + 8" :y="zy(Lr.emitter / 2) + 4" class="dim">N⁺ {{ Lr.emitter }} µm</text>
      <text :x="zx(ZW) + 8" :y="zy((Lr.emitter + Lr.base) / 2) + 8" class="dim">P {{ Lr.base - Lr.emitter }} µm</text>
      <text :x="zx(ZW) + 8" :y="zy((Lr.base + Lr.base + Lr.nm) / 2) + 4" class="dim">N⁻ {{ Lr.nm }} µm</text>
      <text :x="zx(ZW) + 8" :y="zy((Lr.base + Lr.nm + ZOOM) / 2) + 4" class="dim">N⁺ …</text>
      <text :x="zx(ZW / 2)" :y="zy(ZOOM) + 24" text-anchor="middle" class="cap">{{ tx(U.crowdCap[crowd]) }}</text>
    </svg>

    <svg v-else class="sec" viewBox="0 0 720 330" role="img" :aria-label="tx(U.views.top)">
      <rect x="150" y="20" width="420" height="290" rx="6" class="die" />
      <!-- 发射极：上方焊盘 + 向下的指 -->
      <rect x="180" y="36" width="360" height="40" rx="4" class="pad e" />
      <text x="360" y="62" text-anchor="middle" class="tl e">{{ tx(U.topE) }}</text>
      <!-- 发射极指的指尖与基极焊盘之间留出间隙（两者不相连） -->
      <rect v-for="k in FINGERS" :key="'fe' + k" :x="190 + (k - 1) * 72" y="76" width="26" height="172" rx="4" class="finger e" />
      <!-- 基极：下方焊盘 + 向上的指 -->
      <rect x="180" y="266" width="360" height="30" rx="4" class="pad b" />
      <text x="360" y="287" text-anchor="middle" class="tl b">{{ tx(U.topB) }}</text>
      <rect v-for="k in FINGERS - 1" :key="'fb' + k" :x="190 + (k - 1) * 72 + 40" y="96" width="18" height="170" rx="4" class="finger b" />
      <text x="595" y="170" class="dim">{{ tx(U.topC) }}</text>
      <path d="M572 166 H590" class="brk" />
    </svg>

    <div v-if="view === 'section'" class="seg" role="group" :aria-label="tx(U.crowdLabel)">
      <button v-for="k in (['low', 'on', 'off'] as CrowdMode[])" :key="k" :aria-pressed="crowd === k" @click="crowd = k"><Bi :t="U.crowd[k]" /></button>
    </div>
    <p class="pst-note"><Bi :t="view === 'section' ? U.textSection : U.textTop" /></p>
    <p class="scaled"><Bi :t="U.scaled" /></p>
  </section>
</template>

<style scoped>
.seg { align-self: flex-start; flex-wrap: wrap; }
.sec { width: 100%; height: auto; overflow: visible; }
.head { font-family: var(--font-display); font-weight: 700; font-size: 13px; fill: var(--ink); }
.layer { stroke: var(--line); stroke-width: 1; }
.layer.n { fill: color-mix(in srgb, var(--n-region) 45%, var(--surface)); }
.layer.n.heavy { fill: color-mix(in srgb, var(--n-region) 85%, var(--surface)); }
.layer.n.light { fill: color-mix(in srgb, var(--n-region) 16%, var(--surface)); }
.layer.p { fill: color-mix(in srgb, var(--p-region) 55%, var(--surface)); }
.metal { fill: #9aa6bb; stroke: var(--line); stroke-width: 1; }
.dim { font-size: 11.5px; fill: var(--ink-soft); }
.cap { font-size: 12px; font-weight: 700; fill: var(--accent); }
.brk { fill: none; stroke: var(--accent); stroke-width: 2; }
.zoomline { stroke: var(--accent); stroke-width: 1.2; stroke-dasharray: 4 4; }
.tl { font-family: var(--font-display); font-weight: 800; font-size: 13px; }
.tl.e { fill: var(--electron); }
.tl.b { fill: var(--hole); }
.inj path { stroke: var(--electron); stroke-linecap: round; opacity: 0.85; transition: stroke-width 0.4s; }
.lat path { stroke: var(--hole); stroke-width: 2.5; }
.lat-h { fill: var(--hole); }
.die { fill: color-mix(in srgb, var(--n-region) 10%, var(--surface)); stroke: var(--line); stroke-width: 2; }
.pad { stroke: var(--line); stroke-width: 1.5; }
.pad.e, .finger.e { fill: color-mix(in srgb, var(--electron) 40%, var(--surface)); }
.pad.b, .finger.b { fill: color-mix(in srgb, var(--hole) 40%, var(--surface)); }
.finger { stroke: var(--line); stroke-width: 1.2; }
</style>

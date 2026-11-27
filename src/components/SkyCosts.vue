<script setup lang="ts">
// 1.6-4 两个代价：两张标签卡（同 1.1-2 的样式），原因各不相同。
//  ① 漏电流大：粒子舞台反偏（金属的电子翻回 N⁻），反向电压与结温滑块，漏电流–温度图与手册的点
//  ② 耐压上不去：耐压–正向压降图，耐压滑块，读数
import { computed, ref, useId } from 'vue'
import Bi from './Bi.vue'
import Rich from './Rich.vue'
import SkyDeviceStage from './SkyDeviceStage.vue'
import SkyLeakPlot from './SkyLeakPlot.vue'
import SkyBvPlot from './SkyBvPlot.vue'
import TestTabs from './TestTabs.vue'
import { fillBi } from '../app/settings'
import { matAt, PIN, reverseI } from '../engine/physics/pin'
import { reverseSky, skyAtBV } from '../engine/physics/schottky'
import { sci } from '../engine/render/pin/common'
import { BV_RANGE, bvCross, pinAtBV } from '../devices/power-diode/skyData'
import { UI_SKY as U } from '../devices/power-diode/sections/uiSky'
import { UI } from '../devices/power-diode/sections/ui'

type Tab = 'leak' | 'bv'
const tab = ref<Tab>('leak')
const TABS = (['leak', 'bv'] as const).map((key) => ({ key, ...U.costs[key] }))
const PANEL = `sky-costs-${useId()}`

const urev = ref(200)
const tC = ref(25)
const ir = computed(() => reverseSky(urev.value, tC.value))
const irPin = computed(() => reverseI(PIN.URRM, matAt(tC.value)))
const amp = (a: number) => (a >= 1e-3 ? `${(a * 1e3).toPrecision(2)} mA` : a >= 1e-6 ? `${(a * 1e6).toPrecision(2)} µA` : `${(a * 1e9).toPrecision(2)} nA`)
const watt = (p: number) => (p >= 1 ? `${p.toFixed(1)} W` : `${(p * 1e3).toPrecision(2)} mW`)

/** 默认 300 V：一进来就能看到肖特基已经不如 PiN；200 V 附近是两条线与手册点的交汇处 */
const bv = ref(300)
const bvNote = fillBi(U.costs.bvNote, { v: bvCross().toFixed(0) })
const bvNow = computed(() => ({ s: skyAtBV(bv.value), pin: pinAtBV(bv.value) }))
</script>

<template>
  <div class="costs">
    <p class="root"><Bi :t="U.costs.root" /></p>
    <TestTabs v-model="tab" :tabs="TABS" :label="U.costs.test" :fresh="U.costs.new" :panel="PANEL" />

    <div :id="PANEL" role="tabpanel" class="tab-panel" tabindex="0" :aria-labelledby="`${PANEL}-tab-${tab}`">
      <template v-if="tab === 'leak'">
        <SkyDeviceStage v-model:urev="urev" v-model:t-c="tC" view="leak">
          <div class="pst-grid">
            <figure class="chart sp">
              <h3 class="panel-title"><Bi :t="U.costs.leakTitle" /></h3>
              <SkyLeakPlot :urev="urev" :t-c="tC" />
            </figure>
            <div class="pst-side">
              <dl class="pst-ro">
                <dt><Bi :t="U.costs.roIr" /></dt>
                <dd><b class="danger">{{ amp(ir) }}</b></dd>
                <dt><Bi :t="U.costs.roRatio" /></dt>
                <dd><b>{{ sci(ir / irPin, 1) }}</b> ×</dd>
                <dt><Bi :t="U.costs.roLoss" /></dt>
                <dd><b>{{ watt(ir * urev) }}</b></dd>
              </dl>
              <div class="pst-note"><Rich :t="U.costs.leakNote" /></div>
            </div>
          </div>
        </SkyDeviceStage>
      </template>

      <section v-else class="stage panel">
        <div class="stage-bottom">
          <label class="bias fwd">
            <span class="bias-name"><Bi :t="U.costs.bvSlider" /></span>
            <input v-model.number="bv" type="range" :min="BV_RANGE.min" :max="BV_RANGE.max" step="10" />
            <output class="bias-val">{{ bv }}<small> V</small></output>
          </label>
        </div>
        <div class="pst-grid">
          <figure class="chart sp">
            <h3 class="panel-title"><Bi :t="U.costs.bvTitle" /></h3>
            <SkyBvPlot :bv="bv" />
          </figure>
          <div class="pst-side">
            <dl class="pst-ro">
              <dt><Bi :t="U.costs.bvRo.nd" /></dt>
              <dd>{{ sci(bvNow.s.ND, 1) }} cm⁻³ · {{ (bvNow.s.W * 1e4).toFixed(1) }} µm</dd>
              <dt><Bi :t="U.costs.bvRo.sky" /></dt>
              <dd><b class="danger">{{ bvNow.s.U.toFixed(2) }}</b> V（{{ bvNow.s.Ub.toFixed(2) }} + {{ bvNow.s.Ud.toFixed(2) }}）</dd>
              <dt><Bi :t="U.costs.bvRo.pin" /></dt>
              <dd><b>{{ bvNow.pin.toFixed(2) }}</b> V</dd>
            </dl>
            <div class="pst-note"><Rich :t="bvNote" /></div>
          </div>
        </div>
        <p class="scaled"><Bi :t="UI.scaled.skyCosts" /></p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.tab-panel { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.costs { display: flex; flex-direction: column; gap: 10px; }
.root { margin: 0; font-weight: 700; color: var(--accent); }
</style>

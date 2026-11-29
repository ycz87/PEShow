<script setup lang="ts">
// 第 1 章：功率二极管
import { computed, defineAsyncComponent, onMounted, reactive, ref } from 'vue'
import gsap from 'gsap'
import Bi from '../../components/Bi.vue'
import ChapterLayout from '../../components/ChapterLayout.vue'
import SymbolCard from '../../components/SymbolCard.vue'
import PinAppsStage from '../../components/PinAppsStage.vue'
import PinDeviceStage from '../../components/PinDeviceStage.vue'
import PinDilemmaStage from '../../components/PinDilemmaStage.vue'
import PinResultStage from '../../components/PinResultStage.vue'
import PinSectionStage from '../../components/PinSectionStage.vue'
import PinSymbolStage from '../../components/PinSymbolStage.vue'
import PinPackagesStage from '../../components/PinPackagesStage.vue'
import PinStaticAll from '../../components/PinStaticAll.vue'
import PinStaticFwd from '../../components/PinStaticFwd.vue'
import PinStaticRev from '../../components/PinStaticRev.vue'
import PinStaticTemp from '../../components/PinStaticTemp.vue'
import PinDynOn from '../../components/PinDynOn.vue'
import PinDynOff from '../../components/PinDynOff.vue'
import PinDynSoft from '../../components/PinDynSoft.vue'
import PinFastTau from '../../components/PinFastTau.vue'
import PinFastCenters from '../../components/PinFastCenters.vue'
import PinFastSoft from '../../components/PinFastSoft.vue'
import PinFastClasses from '../../components/PinFastClasses.vue'
import PinDynDidt from '../../components/PinDynDidt.vue'
import SkyDeviceStage from '../../components/SkyDeviceStage.vue'
import SkyFwdTable from '../../components/SkyFwdTable.vue'
import SkyOffCompare from '../../components/SkyOffCompare.vue'
import SkyCosts from '../../components/SkyCosts.vue'
import SicCompareStage from '../../components/SicCompareStage.vue'
import SicOffCompare from '../../components/SicOffCompare.vue'
import SicTemp from '../../components/SicTemp.vue'
import DsLayout from '../../components/DsLayout.vue'
import DsTraps from '../../components/DsTraps.vue'
import DsRating from '../../components/DsRating.vue'
import DsLoss from '../../components/DsLoss.vue'
import DsChoose from '../../components/DsChoose.vue'
// 3D 舞台带着 Three.js，只在进入 1.2 的 3D 步骤时才加载
const Diode3DStage = defineAsyncComponent(() => import('../../components/Diode3DStage.vue'))
import PinVA from '../../components/PinVA.vue'
import PinDropChart from '../../components/PinDropChart.vue'
import { exposeDebug } from '../../app/debug'
import { useSteps } from '../../app/useSteps'
import { CHAPTER } from './sections'
import { UI } from './sections/ui'
import { UI_SKY } from './sections/uiSky'
import { UI_SIC } from './sections/uiSic'
import type { PinState, Step } from './sections/types'

const s = reactive<PinState>({ urev: 600, current: 30 })
const stage = ref<{ togglePlay(): void }>()

const { secIdx, stepIdx, step, go, onExtraKey } = useSteps(CHAPTER.sections, enter)

/** 进入一步：按步骤设定电压与电流（数值用补间过渡） */
function enter(st: Step) {
  gsap.killTweensOf(s)
  const to: Partial<PinState> = {}
  if (st.urev !== undefined) to.urev = st.urev
  if (st.current !== undefined) to.current = st.current
  if (Object.keys(to).length) gsap.to(s, { ...to, duration: 1, ease: 'power2.inOut' })
}

function update(p: Partial<PinState>) {
  gsap.killTweensOf(s, Object.keys(p).join(','))
  Object.assign(s, p)
}

/** 结构、反偏、正偏用第 0 章的粒子舞台；换步时同一个舞台连续运行 */
const onDevice = computed(() => ['structure', 'reverse', 'ohmic', 'forward'].includes(step.value.mode))

/** TO-247 与平板压接型两步共用一个 3D 舞台（换步时换模型） */
const on3d = computed(() => ['to247', 'pressfit'].includes(step.value.mode))

/** 二极管符号的导通状态：正偏画面里点亮 */
/** 1.6 看舞台此刻是否导通（第 4 步没有导通的画面，不点亮） */
const conducting = computed(() => (onSky.value ? !!skyView.value && skyOn.value : ['forward', 'ohmic', 'result'].includes(step.value.mode)))

/** 1.6 肖特基二极管：符号换成肖特基的；前三步共用一个粒子舞台（换步时连续运行） */
const onSky = computed(() => secIdx.value === CHAPTER.sections.findIndex((x) => x.id === '1.6'))
/** 1.7 SiC 肖特基二极管：也用肖特基的符号（不随舞台点亮）；前两步共用 Si / SiC 对比舞台（换步时连续运行） */
const onSic = computed(() => secIdx.value === CHAPTER.sections.findIndex((x) => x.id === '1.7'))
const SIC_VIEW = { sicField: 'field', sicDrift: 'drift' } as const
const sicView = computed(() => SIC_VIEW[step.value.mode as keyof typeof SIC_VIEW])
const SKY_VIEW = { skyContact: 'contact', skyForward: 'forward', skyReverse: 'reverse' } as const
const skyView = computed(() => SKY_VIEW[step.value.mode as keyof typeof SKY_VIEW])
/** 肖特基舞台此刻是否导通（第 3 步随"关断"按钮变化） */
const skyOn = ref(false)

onExtraKey((e) => {
  // 这一步没有可播放的舞台（如 1.6-4）时不截走空格
  if (e.key !== ' ' || !stage.value) return false
  stage.value.togglePlay()
  return true
})

onMounted(() => {
  exposeDebug({ goStep: go })
  go(0, 0)
})

const TEXT = {
  crumb: { zh: '第 1 章　功率二极管', en: 'Chapter 1  Power diode' },
  symNote: { zh: '符号与普通二极管相同；阳极 A 接 P⁺，阴极 K 接 N⁺。', en: 'Same symbol as any diode: anode A is P⁺, cathode K is N⁺.' },
  model: { zh: '示例 PiN 二极管为理想化模型（1200 V 级，N⁻ 区 1.3×10¹⁴ cm⁻³、120 µm），参数只为演示规律，不对应具体型号。', en: 'The example PiN diode is an idealised 1200 V model; its parameters illustrate trends and match no real part.' },
}
</script>

<template>
  <ChapterLayout
    :content="CHAPTER"
    :crumb="TEXT.crumb"
    :sec-idx="secIdx"
    :step-idx="stepIdx"
    :model-note="TEXT.model"
    :has-charts="step.charts.length > 0"
    @go="go"
  >
    <template #symbol>
      <SymbolCard :conducting="conducting" :note="onSky ? UI_SKY.symNote : onSic ? UI_SIC.symNote : TEXT.symNote" :schottky="onSky || onSic" />
    </template>

    <template #stage>
      <PinDeviceStage v-if="onDevice" ref="stage" :step="step" :s="s" @update="update" />
      <Diode3DStage v-else-if="on3d" ref="stage" :step="step" />
      <PinSectionStage v-else-if="step.mode === 'section'" :step="step" />
      <PinSymbolStage v-else-if="step.mode === 'symbol'" :step="step" />
      <PinPackagesStage v-else-if="step.mode === 'packages'" :step="step" />
      <PinResultStage v-else-if="step.mode === 'result'" ref="stage" :step="step" :s="s" @update="update" />
      <PinDilemmaStage v-else-if="step.mode === 'dilemma'" :step="step" />
      <PinAppsStage v-else-if="step.mode === 'apps'" ref="stage" :step="step" />
      <PinStaticAll v-else-if="step.mode === 'staticAll'" />
      <PinStaticFwd v-else-if="step.mode === 'staticFwd'" />
      <PinStaticRev v-else-if="step.mode === 'staticRev'" />
      <PinStaticTemp v-else-if="step.mode === 'staticTemp'" />
      <PinDynOn v-else-if="step.mode === 'dynOn'" />
      <PinDynOff v-else-if="step.mode === 'dynOff'" />
      <PinDynDidt v-else-if="step.mode === 'dynDidt'" />
      <PinDynSoft v-else-if="step.mode === 'dynSoft'" />
      <PinFastTau v-else-if="step.mode === 'fastTau'" />
      <PinFastCenters v-else-if="step.mode === 'fastCenters'" />
      <PinFastSoft v-else-if="step.mode === 'fastSoft'" />
      <PinFastClasses v-else-if="step.mode === 'fastClasses'" />
      <SkyDeviceStage v-else-if="skyView" ref="stage" :view="skyView" @conducting="skyOn = $event">
        <template #default="{ off }">
          <SkyFwdTable v-if="skyView === 'forward'" />
          <SkyOffCompare v-else-if="skyView === 'reverse'" :off="off" />
        </template>
      </SkyDeviceStage>
      <SkyCosts v-else-if="step.mode === 'skyCosts'" />
      <SicCompareStage v-else-if="sicView" ref="stage" :view="sicView" />
      <SicOffCompare v-else-if="step.mode === 'sicOff'" />
      <SicTemp v-else-if="step.mode === 'sicTemp'" />
      <DsLayout v-else-if="step.mode === 'dsLayout'" @go="go" />
      <DsTraps v-else-if="step.mode === 'dsTraps'" />
      <DsRating v-else-if="step.mode === 'dsRating'" />
      <DsLoss v-else-if="step.mode === 'dsLoss'" />
      <DsChoose v-else-if="step.mode === 'dsChoose'" />
      <section v-else class="wip panel"><Bi :t="UI.wip" /></section>
    </template>

    <template #charts>
      <template v-for="c in step.charts" :key="c">
        <PinVA v-if="c === 'va'" :step="step" :s="s" />
        <PinDropChart v-else-if="c === 'drop'" :step="step" :s="s" />
      </template>
    </template>
  </ChapterLayout>
</template>

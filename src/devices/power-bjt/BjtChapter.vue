<script setup lang="ts">
// 第 2 章：功率 BJT
import { computed, onMounted, ref } from 'vue'
import Bi from '../../components/Bi.vue'
import ChapterLayout from '../../components/ChapterLayout.vue'
import SymbolCard from '../../components/SymbolCard.vue'
import BjtSymbol from '../../components/BjtSymbol.vue'
import BjtNeed from '../../components/BjtNeed.vue'
import BjtStage from '../../components/BjtStage.vue'
import BjtSymbolStage from '../../components/BjtSymbolStage.vue'
import BjtSection from '../../components/BjtSection.vue'
import BjtPackages from '../../components/BjtPackages.vue'
import BjtFamily from '../../components/BjtFamily.vue'
import BjtQuasi from '../../components/BjtQuasi.vue'
import BjtBeta from '../../components/BjtBeta.vue'
import BjtBlock from '../../components/BjtBlock.vue'
import BjtSwWave from '../../components/BjtSwWave.vue'
import BjtSwDrive from '../../components/BjtSwDrive.vue'
import BjtSoa from '../../components/BjtSoa.vue'
import BjtSbWhat from '../../components/BjtSbWhat.vue'
import BjtSecondBreakdown from '../../components/BjtSecondBreakdown.vue'
import BjtRbsoa from '../../components/BjtRbsoa.vue'
import BjtDarlington from '../../components/BjtDarlington.vue'
import BjtRetire from '../../components/BjtRetire.vue'
import { exposeDebug } from '../../app/debug'
import { useSteps } from '../../app/useSteps'
import { CHAPTER } from './sections'
import { UI_BJT as U } from './sections/ui'
import type { Section, Step } from './sections/types'

const stage = ref<{ togglePlay(): void }>()
const { step, secIdx, stepIdx, go, onExtraKey } = useSteps<Step, Section>(CHAPTER.sections, () => {})

/** 2.1 的三步粒子舞台：厚基区一个、薄基区两步共用一个（换步时连续运行） */
const STAGE_VIEW = { thick: 'thick', thin: 'thin', gain: 'gain' } as const
const stageView = computed(() => STAGE_VIEW[step.value.mode as keyof typeof STAGE_VIEW])

/** 标题区的符号：2.1 薄基区的两步（集电极有电流）时点亮；厚基区集电极几乎没有电流，不点亮 */
const conducting = computed(() => stageView.value === 'thin' || stageView.value === 'gain')

onExtraKey((e) => {
  if (e.key !== ' ' || !stage.value) return false
  stage.value.togglePlay()
  return true
})

onMounted(() => {
  exposeDebug({ goStep: go })
  go(0, 0)
})
</script>

<template>
  <ChapterLayout
    :content="CHAPTER"
    :crumb="U.crumb"
    :sec-idx="secIdx"
    :step-idx="stepIdx"
    :model-note="U.model"
    :has-charts="false"
    @go="go"
  >
    <template #symbol>
      <SymbolCard :conducting="conducting" :note="U.symNote">
        <BjtSymbol :conducting="conducting" />
      </SymbolCard>
    </template>

    <template #stage>
      <BjtStage v-if="stageView" :key="stageView === 'thick' ? 'thick' : 'thin'" ref="stage" :view="stageView" />
      <BjtNeed v-else-if="step.mode === 'need'" />
      <BjtSymbolStage v-else-if="step.mode === 'symbol'" />
      <BjtSection v-else-if="step.mode === 'section'" />
      <BjtPackages v-else-if="step.mode === 'packages'" />
      <BjtFamily v-else-if="step.mode === 'family'" />
      <BjtQuasi v-else-if="step.mode === 'quasi'" />
      <BjtBeta v-else-if="step.mode === 'beta'" />
      <BjtBlock v-else-if="step.mode === 'block'" />
      <BjtSwWave v-else-if="step.mode === 'swWave'" />
      <BjtSwDrive v-else-if="step.mode === 'swDrive'" />
      <BjtSbWhat v-else-if="step.mode === 'sbWhat'" ref="stage" />
      <BjtSecondBreakdown v-else-if="step.mode === 'sb'" ref="stage" />
      <BjtSoa v-else-if="step.mode === 'soa'" />
      <BjtRbsoa v-else-if="step.mode === 'rbsoa'" />
      <BjtDarlington v-else-if="step.mode === 'darlington'" />
      <BjtRetire v-else-if="step.mode === 'retire'" />
      <section v-else class="wip panel"><Bi :t="U.wip" /></section>
    </template>
  </ChapterLayout>
</template>

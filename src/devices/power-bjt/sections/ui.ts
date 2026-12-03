// 第 2 章界面文字：章节、2.1 粒子舞台、2.2 结构（与讲解内容分开）。2.3 起各节的界面文字见 uiStatic.ts、uiSwitch.ts、uiSoa.ts
import { COMMON_UI } from '../../common/ui'

export const UI_BJT = {
  ...COMMON_UI,
  crumb: { zh: '第 2 章　功率 BJT', en: 'Chapter 2  Power BJT' },
  model: {
    zh: '示例功率 BJT 为理想化模型（NPN，N⁻ 集电区 3×10¹⁴ cm⁻³、60 µm，芯片 0.06 cm²），参数按 onsemi MJE13007（700 V / 400 V / 8 A）手册的典型曲线标定，只为演示规律。',
    en: 'The example power BJT is an idealised NPN model calibrated to the typical curves of the onsemi MJE13007 (700 V / 400 V / 8 A); it illustrates trends only.',
  },
  symNote: { zh: 'NPN 晶体管：B 基极、C 集电极、E 发射极；箭头指向发射极电流的方向。', en: 'NPN transistor: base B, collector C, emitter E; the arrow shows emitter current.' },
  regions: {
    e: { zh: '发射区 N⁺', en: 'Emitter N⁺' },
    b: { zh: '基区 P', en: 'Base P' },
    c: { zh: '集电区 N', en: 'Collector N' },
    depl: { zh: '耗尽层', en: 'Depletion' },
  },
  counters: {
    e: { zh: '发射极流入电子', en: 'e⁻ into E' },
    b: { zh: '基极送进空穴', en: 'holes into B' },
    c: { zh: '集电极流出电子', en: 'e⁻ out of C' },
  },
  stage: {
    since: { zh: '计数 {t} 秒（舞台时间）', en: 'Counting for {t} s (stage time)' },
    ratio: { zh: '集电极流出 ÷ 基极送进 ≈', en: 'Collector ÷ base ≈' },
    ratioWait: { zh: '集电极流出 ÷ 基极送进：再数一会儿……', en: 'Collector ÷ base: counting…' },
    ib: { zh: '基极电流（舞台）', en: 'Base current (stage)' },
    ibUnit: { zh: '个空穴/秒', en: 'holes/s' },
    ibHint: { zh: '每秒从基极送进的空穴个数（舞台上的粒子）', en: 'Holes injected at the base per second (stage particles)' },
    rates: { zh: '每秒：基极送进 {b} 个空穴，集电极流出 {c} 个电子', en: 'Per second: {b} holes in at B, {c} electrons out at C' },
    state: {
      thick: { zh: '基区约是电子扩散长度的 3 倍：注入的电子大多在基区复合（亮圈），基极要不停补空穴，集电极几乎收不到电子。', en: 'The base is ~3 diffusion lengths wide: injected electrons recombine; almost none reach the collector.' },
      thin: { zh: '基区只有扩散长度的约 0.3 倍：注入的电子大多穿过基区，被集电结的电场扫进集电区。', en: 'The base is ~0.3 diffusion lengths wide: most injected electrons reach the collector.' },
      gain: { zh: '基极送进的空穴多了，发射结势垒降低、注入增多，集电极电流按比例跟着变。', en: 'More base holes lower the emitter barrier; the collector current follows in proportion.' },
    },
    where: { zh: '基极送进的空穴去哪了：在基区与穿过的电子复合，或越过发射结反注入发射区（在那里很快复合）。', en: 'Base holes either recombine in the base or are back-injected into the emitter.' },
    real: { zh: '真实功率 BJT 在额定电流附近 β 约 5–20，小信号管可上百；舞台上浓度比被压缩了，只有约 3。', en: 'Real power BJTs: β ≈ 5–20 near rated current; the compressed stage gives only ~3.' },
    scaled: {
      zh: '与第 0 章同一套粒子。浓度压缩：发射区电子 : 基区空穴 : 集电区电子 = 12 : 1 : 0.75（真实约 10²⁰ : 10¹⁷ : 10¹⁵ cm⁻³）。基区电子的扩散长度是舞台上的固定值（薄基区约 0.31 倍、厚基区约 3 倍）；发射区反注入空穴的寿命取基区的 1/30。电场箭头、耗尽层宽度、电子在耗尽层里的速度是示意；计数器数的是舞台上的粒子，不是安培。',
      en: 'Same particles as chapter 0. Densities compressed (emitter : base : collector = 12 : 1 : 0.75; real ~10²⁰ : 10¹⁷ : 10¹⁵ cm⁻³). The base diffusion length is fixed on stage (thin base ≈ 0.31 L, thick ≈ 3 L); emitter hole lifetime is 1/30 of the base value. Fields, widths and speeds are illustrative; counters count stage particles, not amperes.',
    },
  },
  legend: {
    recomb: { zh: '复合（亮圈）', en: 'Recombination (flash)' },
  },
  densityHint: { zh: '粒子越多越像真实的连续分布，但电脑负担越重；各区的比例不变', en: 'More particles look more continuous; region ratios stay fixed' },
}

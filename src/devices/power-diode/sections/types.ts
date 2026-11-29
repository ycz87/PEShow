// 第 1 章（功率二极管）的步骤设定：在各章共用的 StepBase / SectionBase 上加舞台画面、工具与图表
import type { SectionBase, StepBase } from '../../common/content'

export type { Formula, Line, Mood } from '../../common/content'

/**
 * PiN 舞台的画面
 * - apps：电力电子要什么（应用卡片 + 电压–电流对数图，Canvas）
 * - dilemma：普通 PN 结的两难（浓而短、淡而长两个结，比耐压 / 比压降，粒子舞台）
 * - result：结果，同样电流下"没有 / 有电导调制"上下并排（粒子舞台）
 * - structure：P⁺N⁻N⁺ 三层结构
 * - ohmic：正偏，假想 P⁺ 不注入空穴、只有 N⁻ 自己的电子导电（单极型的情形）
 * - reverse：反偏，N⁻ 区的电场三角形
 * - forward：正偏，P⁺ 注入空穴，电导调制
 *
 * 1.2 的各步：
 * - symbol：电气符号，与 1.1 的 P⁺N⁻N⁺ 对应
 * - section：纵向剖面图（真实比例 ↔ 舞台压缩，终端结构）
 * - to247：TO-247 单管的 3D 模型（Three.js）
 * - pressfit：平板压接型的 3D 模型（Three.js）
 * - packages：其他封装形式（实物照片 + 简图）
 *
 * 1.3 的各步（静态特性图 + 参数卡片，不用粒子舞台）：
 * - staticAll：完整的 V-A 曲线，三个工作区
 * - staticFwd：正向特性、直线近似与正向参数
 * - staticRev：反向特性、击穿与反向参数
 * - staticTemp：温度对正向、反向特性与参数的影响
 *
 * 1.4 的各步（测试电路 + 波形 + N⁻ 区载流子分布，时间游标）：
 * - dynOn：开通，正向恢复
 * - dynOff：关断，反向恢复
 * - dynDidt：手册的 di_F/dt 测法（t_a、t_b、I_RM、软度）与动态参数表
 * - dynSoft：软恢复与硬恢复（手册测法下叠在一张图上）
 *
 * 1.5 的各步：
 * - fastTau：寿命滑块、载流子分布、U_F–Q_F 折中曲线与关断波形
 * - fastCenters：复合中心的能带图动画与四种寿命控制方法
 * - fastSoft：同样存储电荷下的两种分布（强阳极 / 弱阳极）
 * - fastClasses：按恢复速度分类与选用
 *
 * 1.6 的各步（粒子舞台跑 SkySim：金属 / N⁻ / N⁺）：
 * - skyContact：金属–半导体接触与势垒区（重新接触）
 * - skyForward：正向导通，只有电子
 * - skyReverse：导通 / 关断切换，与示例 PiN 的关断波形对比
 * - skyCosts：两个代价（漏电流大、耐压上不去）
 *
 * 1.7 的各步：
 * - sicField：1200 V 的 Si 与 SiC 漂移区同一把尺并排（粒子舞台），反偏的电场三角形
 * - sicDrift：同样两只正偏 30 A，单极型漂移区的压降
 * - sicOff：手册测法下示例 SiC 肖特基与示例 PiN 的关断，结温滑块
 * - sicTemp：正向压降的温度系数与 MPS 结构
 *
 * 1.8 的各步（手册数值与估算，不用粒子舞台）：
 * - dsLayout：STTH3012 手册的版面（按结构重排），点击区块回顾对应小节
 * - dsTraps：读手册的三个要点（典型 / 最大、测试条件、表格与曲线不一致）
 * - dsRating：选耐压（母线电压滑块）与选电流（幅值、导通比例滑块）
 * - dsLoss：损耗与结温，STTH3012 与 STPSC20H12 对比，开关频率滑块
 * - dsChoose：按频率 × 电压选类型，选型原则
 */
export type PinMode =
  | 'apps' | 'dilemma' | 'structure' | 'reverse' | 'ohmic' | 'forward' | 'result'
  | 'symbol' | 'section' | 'to247' | 'pressfit' | 'packages'
  | 'staticAll' | 'staticFwd' | 'staticRev' | 'staticTemp'
  | 'dynOn' | 'dynOff' | 'dynDidt' | 'dynSoft'
  | 'fastTau' | 'fastCenters' | 'fastSoft' | 'fastClasses'
  | 'skyContact' | 'skyForward' | 'skyReverse' | 'skyCosts'
  | 'sicField' | 'sicDrift' | 'sicOff' | 'sicTemp'
  | 'dsLayout' | 'dsTraps' | 'dsRating' | 'dsLoss' | 'dsChoose'

/**
 * 舞台工具
 * - urev：反向电压滑块
 * - current：正向电流滑块
 * - trace：追踪一个空穴
 */
export type ToolId = 'urev' | 'current' | 'trace'

/** 舞台下方的图表：va = V-A 曲线；drop = N⁻ 区压降随电流的变化（无 / 有空穴注入） */
export type ChartId = 'va' | 'drop'

export interface Step extends StepBase {
  mode: PinMode
  tools: ToolId[]
  charts: ChartId[]
  /** 进入这一步时的反向电压（V，正值） */
  urev?: number
  /** 进入这一步时的正向电流（A） */
  current?: number
  /** V-A 曲线这一步显示哪些部分：反向段、无电导调制的欧姆直线、正向段 */
  va?: { rev?: boolean; ohmic?: boolean; fwd?: boolean }
}

export type Section = SectionBase<Step>

/** 舞台状态由章节页面持有（舞台与 V-A 曲线用同一组值） */
export interface PinState {
  /** 反向电压（V，正值） */
  urev: number
  /** 正向电流（A） */
  current: number
}

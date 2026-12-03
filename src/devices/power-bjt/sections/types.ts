// 第 2 章（功率 BJT）的步骤设定：在各章共用的 StepBase / SectionBase 上加舞台画面
import type { SectionBase, StepBase } from '../../common/content'

/**
 * 各步的舞台画面
 *
 * 2.1 从二极管到三极管：
 * - need：为什么需要可控开关（电路与器件分类，不用粒子舞台）
 * - thick：两个背靠背的 PN 结，基区很厚（粒子舞台）
 * - thin：基区变薄，电子穿过基区被集电结收走（粒子舞台）
 * - gain：基极电流控制集电极电流（粒子舞台，基极电流滑块）
 *
 * 2.2 功率 BJT 的结构：
 * - symbol：图形符号与三个区
 * - section：纵向剖面（真实尺寸）与俯视的叉指结构、电流集边（示意）
 * - packages：封装
 *
 * 2.3 静态特性：
 * - family：输出特性曲线族与四个工作区
 * - quasi：准饱和，N⁻ 区的空穴分布
 * - beta：电流增益与饱和压降随电流的变化
 * - block：基极接法不同，耐压不同
 *
 * 2.4 开关特性：
 * - swWave：电阻负载的开关波形与四个开关时间
 * - swDrive：基极驱动的取舍（过驱动、反向基极电流、贝克钳位）
 *
 * 2.5 二次击穿与安全工作区：
 * - sbWhat：二次击穿是什么（图示仪上的曲线，示意）
 * - sb：二次击穿为什么会发生：热正反馈（示意模型）
 * - soa：正偏安全工作区（MJE13007 手册）
 * - rbsoa：关断轨迹与反偏安全工作区
 *
 * 2.6 达林顿、模块与退场：
 * - darlington：达林顿接法与 GTR 模块
 * - retire：为什么被 MOSFET、IGBT 取代，与后面各章的联系
 */
export type BjtMode =
  | 'need' | 'thick' | 'thin' | 'gain'
  | 'symbol' | 'section' | 'packages'
  | 'family' | 'quasi' | 'beta' | 'block'
  | 'swWave' | 'swDrive'
  | 'sbWhat' | 'sb' | 'soa' | 'rbsoa'
  | 'darlington' | 'retire'

export interface Step extends StepBase {
  mode: BjtMode
}

export type Section = SectionBase<Step>

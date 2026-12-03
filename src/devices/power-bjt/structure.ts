// 2.2 剖面图的各层厚度（µm，自芯片正面向下）：N⁻ 的厚度与 bjt.ts 的示例器件一致，
// 发射区、基区结深与衬底厚度取同类高压管的常见量级（不对应具体型号）
import { BJT } from '../../engine/physics/bjt'

const nm = Math.round(BJT.WC * 1e4)

export const BJT_LAYERS = {
  /** 发射区结深 */
  emitter: 8,
  /** 基区结深（基区宽度 = 基区结深 − 发射区结深） */
  base: 18,
  /** N⁻ 漂移区厚度 */
  nm,
  /** N⁺ 衬底 */
  sub: 200,
  total: 18 + nm + 200,
}

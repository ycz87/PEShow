// 图表共用的坐标小工具：折线路径、对数刻度（第 1 章静态特性、第 2 章各图共用）

/** 折线路径 */
export const toPath = (pts: [number, number][], X: (u: number) => number, Y: (i: number) => number) =>
  pts.map(([u, i], k) => `${k ? 'L' : 'M'}${X(u).toFixed(1)} ${Y(i).toFixed(1)}`).join(' ')

const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
/** 10 的整数次幂写成 10ⁿ（0.001 … 1000 写成小数） */
export function pow10Label(k: number) {
  if (k >= -3 && k <= 3) return String(10 ** k)
  return '10' + String(k).split('').map((c) => SUP[c]).join('')
}

/** 对数刻度：主刻度 10ᵏ，细刻度 2…9 × 10ᵏ */
export function logTicks(lo: number, hi: number) {
  const majors: number[] = []
  const minors: number[] = []
  for (let k = Math.floor(Math.log10(lo)); k <= Math.ceil(Math.log10(hi)); k++) {
    const v = 10 ** k
    if (v >= lo * 0.999 && v <= hi * 1.001) majors.push(k)
    for (let d = 2; d <= 9; d++) if (d * v > lo && d * v < hi) minors.push(d * v)
  }
  return { majors, minors }
}

/** 对数坐标的映射：[lo, hi] → [p0, p1]（像素），超出范围时夹在端点 */
export function logScale(lo: number, hi: number, p0: number, p1: number) {
  const L0 = Math.log10(lo)
  const L1 = Math.log10(hi)
  return (v: number) => p0 + ((Math.min(L1, Math.max(L0, Math.log10(Math.max(v, 1e-300)))) - L0) / (L1 - L0)) * (p1 - p0)
}

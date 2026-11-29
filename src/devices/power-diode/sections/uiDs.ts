// 1.8 数据手册与选型的界面文字：手册版面、读手册的三个要点、选耐压与电流、损耗与结温、选类型
import type { BiText } from '../../../app/settings'

/** 手册版面的一块：对应哪几个参数，在哪一节讲过（sec = 节号，step = 该节第几步，从 0 起） */
export interface DsBlock {
  key: string
  name: BiText
  /** 版面上的简短内容（按手册重新排版，不是原件） */
  lines: string[]
  /** 这一块用来做什么 */
  role: BiText
  links: { sec: string; step: number; label: BiText }[]
  /** 颜色：static = 1.3 静态，dynamic = 1.4 动态，thermal = 1.8 热与损耗，other = 其他 */
  tone: 'static' | 'dynamic' | 'thermal' | 'other'
}

export const DS_BLOCKS: DsBlock[] = [
  {
    key: 'front',
    name: { zh: '首页：产品概要', en: 'Front page: product summary' },
    lines: ['I_F(AV) 30 A · U_RRM 1200 V', 'U_F (typ.) 1.30 V · t_rr (typ.) 48 ns', 'T_j (max.) 175 °C', 'Features · Applications · Packages'],
    role: { zh: '先看清是什么器件、几伏几安、什么封装。首页的"典型值"往往是最好看的条件，要到后面的表格里核对条件（下一步）。', en: 'What the part is, its voltage, current and packages. Front-page "typical" numbers are often the best-looking conditions; check them in the tables (next step).' },
    links: [{ sec: '1.8', step: 1, label: { zh: '1.8-2 读手册的三个要点', en: '1.8-2 Three points' } }],
    tone: 'other',
  },
  {
    key: 'abs',
    name: { zh: '表 1　绝对最大额定值（除注明外为 25 °C）', en: 'Table 1  Absolute ratings (25 °C unless stated)' },
    lines: ['U_RRM 1200 V', 'I_F(RMS) 50 A', 'I_F(AV) 30 A（δ = 0.5 方波；T_C：DO-247 140 °C、DO-247 LL 135 °C、TO-220AC 130 °C）', 'I_FSM 210 A（非重复浪涌，10 ms 正弦，25 °C）', 'T_j 175 °C · T_stg −65…175 °C'],
    role: { zh: '**额定值**：厂家规定的上限，任何时候都不能超过；每个电流额定值都带着波形和壳温条件。', en: '**Ratings**: limits never to be exceeded; every current rating carries a waveform and case temperature.' },
    links: [
      { sec: '1.3', step: 1, label: { zh: '1.3-2 正向参数（I_F(AV)、I_FSM…）', en: '1.3-2 Forward ratings' } },
      { sec: '1.3', step: 2, label: { zh: '1.3-3 反向参数（U_RRM…）', en: '1.3-3 Reverse ratings' } },
    ],
    tone: 'static',
  },
  {
    key: 'thermal',
    name: { zh: '表 2　热参数', en: 'Table 2  Thermal parameters' },
    lines: ['R_th(j-c)：DO-247 0.36 / 0.51 °C/W', 'DO-247 LL 0.37 / 0.53 · TO-220AC 0.44 / 0.62', '（典型 / 最大）'],
    role: { zh: '结到管壳的热阻：损耗 × 热阻 + 壳温 = 结温。同一颗芯片，封装不同，热阻和额定电流的条件也不同。', en: 'Junction-to-case resistance: loss × R_th + case temperature = junction temperature. Different packages, different R_th and current conditions.' },
    links: [{ sec: '1.8', step: 3, label: { zh: '1.8-4 算损耗与结温', en: '1.8-4 Loss and T_j' } }],
    tone: 'thermal',
  },
  {
    key: 'static',
    name: { zh: '表 3　静态电气特性', en: 'Table 3  Static characteristics' },
    lines: ['I_R（U_R = 1200 V）：25 °C 最大 20 µA；125 °C 典型 15 / 最大 150 µA', 'U_F（30 A）：25 °C 最大 2.25 V', '125 °C 1.35 / 2.05 V · 150 °C 1.30 / 1.95 V', 'P = 1.60 × I_F(AV) + 0.012 × I_F(RMS)²'],
    role: { zh: '**特性值**：在规定条件下测得，分典型值和最大值。表下的公式就是 1.3 的直线近似（U_TO、r_T），用来算导通损耗。', en: '**Characteristics** measured under stated conditions, typical and maximum. The formula below is the 1.3 straight-line model for conduction loss.' },
    links: [
      { sec: '1.3', step: 1, label: { zh: '1.3-2 正向特性与 U_TO、r_T', en: '1.3-2 Forward, U_TO, r_T' } },
      { sec: '1.3', step: 2, label: { zh: '1.3-3 反向特性与 I_R', en: '1.3-3 Reverse, I_R' } },
    ],
    tone: 'static',
  },
  {
    key: 'dynamic',
    name: { zh: '表 4　动态电气特性 + 图 1', en: 'Table 4  Dynamic characteristics + Fig. 1' },
    lines: ['t_rr（1 A、30 V、25 °C）：50 A/µs 最大 115 ns', '100 A/µs 57 / 80 ns · 200 A/µs 典型 48 ns', 'I_RM 25 / 35 A · Q_rr 5.7 µC（125 °C，标 60 A、600 V、200 A/µs）', '图 1：t_a、t_b、量到 0.1 I_RM'],
    role: { zh: '反向恢复参数，每一个都带着电流、电压、dI_F/dt、结温四个条件；图 1 说明量法。', en: 'Recovery parameters, each with current, voltage, dI_F/dt and temperature; Fig. 1 shows how they are measured.' },
    links: [{ sec: '1.4', step: 2, label: { zh: '1.4-3 手册的测法与动态参数', en: '1.4-3 Datasheet test' } }],
    tone: 'dynamic',
  },
  {
    key: 'curves',
    name: { zh: '特性曲线（图 2–12）', en: 'Curves (Figs. 2–12)' },
    lines: ['图 2 导通损耗–平均电流 · 图 3 U_F–I_F', '图 4 瞬态热阻抗 Z_th', '图 5 I_RM · 图 6 t_rr · 图 7 Q_rr（都对 dI_F/dt，600 V、125 °C）', '图 8 软度 · 图 9 动态参数随结温 · 图 10–11 正向恢复 · 图 12 结电容'],
    role: { zh: '表格只给几个点，曲线给出随电流、dI_F/dt、温度的变化。算实际工况，主要靠曲线。', en: 'Tables give a few points; curves show the trends. Real operating points come from the curves.' },
    links: [
      { sec: '1.3', step: 1, label: { zh: '1.3-2 正向曲线', en: '1.3-2 Forward curve' } },
      { sec: '1.4', step: 2, label: { zh: '1.4-3 动态参数', en: '1.4-3 Dynamic' } },
      { sec: '1.8', step: 3, label: { zh: '1.8-4 用曲线算恢复损耗', en: '1.8-4 Recovery loss' } },
    ],
    tone: 'dynamic',
  },
  {
    key: 'pkg',
    name: { zh: '封装尺寸与订货信息', en: 'Package outlines and ordering' },
    lines: ['DO-247 · DO-247 LL · TO-220AC', '外形尺寸、引脚、标记、包装数量'],
    role: { zh: '机械尺寸、引脚定义与订货型号。', en: 'Mechanical outline, pinout and order codes.' },
    links: [{ sec: '1.2', step: 2, label: { zh: '1.2-3 TO-247 单管', en: '1.2-3 TO-247' } }],
    tone: 'other',
  },
]

/** 读手册的三个要点（标签卡） */
export type TrapKey = 'max' | 'cond' | 'mismatch'

export const UI_DS = {
  refTitle: { zh: '本节用到的手册', en: 'Datasheets used here' },
  refBody: { zh: '数值都从 ST 官网的手册 PDF 读取（"≈"为曲线读数）；版面按手册结构重新排版，不是原件。', en: 'Values read from ST’s datasheet PDFs ("≈" = read from curves); the layout is re-drawn, not the original.' },

  layout: {
    title: { zh: 'STTH3012 数据手册的版面（按原手册结构重排）', en: 'STTH3012 datasheet layout (re-drawn)' },
    pick: { zh: '点一块，看它是做什么的', en: 'Click a block to see what it is for' },
    pages: { zh: '共 14 页：第 1 页首页，第 2–3 页表格，第 4–5 页曲线，第 6 页起是封装', en: '14 pages: front page, tables on 2–3, curves on 4–5, packages from 6' },
    review: { zh: '回顾', en: 'Review' },
    legend: [
      { tone: 'static', t: { zh: '静态（1.3）', en: 'Static (1.3)' } },
      { tone: 'dynamic', t: { zh: '动态（1.4）', en: 'Dynamic (1.4)' } },
      { tone: 'thermal', t: { zh: '热与损耗（1.8）', en: 'Thermal and loss (1.8)' } },
      { tone: 'other', t: { zh: '其他', en: 'Other' } },
    ] as { tone: DsBlock['tone']; t: BiText }[],
    order: { zh: '**读的顺序**：首页（是什么器件）→ 表 1 额定值（不能超过什么）→ 表 3、表 4 特性值（在什么条件下表现如何）→ 曲线（实际工况的数）→ 表 2 热阻（结温够不够）。', en: '**Reading order**: front page → Table 1 ratings → Tables 3–4 characteristics → curves for the real operating point → Table 2 for junction temperature.' },
  },

  traps: {
    label: { zh: '读手册的三个要点', en: 'Three points' },
    fresh: { zh: '还没看', en: 'Not seen' },
    tabs: {
      max: { tag: { zh: '要点 ①', en: 'Point 1' }, title: { zh: '典型值 ≠ 最大值', en: 'Typical ≠ maximum' }, sub: { zh: '设计按最大值', en: 'Design to the maximum' } },
      cond: { tag: { zh: '要点 ②', en: 'Point 2' }, title: { zh: '看测试条件', en: 'Check the conditions' }, sub: { zh: '首页的数最"好看"', en: 'The front page looks best' } },
      mismatch: { tag: { zh: '要点 ③', en: 'Point 3' }, title: { zh: '表格与曲线对不上', en: 'Table vs curves' }, sub: { zh: '估算与定型分开对待', en: 'Estimate vs final design' } },
    } as Record<TrapKey, { tag: BiText; title: BiText; sub: BiText }>,
    maxTitle: { zh: 'STTH3012：同一个参数的典型值与最大值', en: 'STTH3012: typical vs maximum' },
    maxRows: [
      { name: { zh: 'U_F（30 A、125 °C）', en: 'U_F (30 A, 125 °C)' }, typ: 1.35, max: 2.05, unit: 'V' },
      { name: { zh: 'I_R（1200 V、125 °C）', en: 'I_R (1200 V, 125 °C)' }, typ: 15, max: 150, unit: 'µA' },
      { name: { zh: 't_rr（1 A、30 V、100 A/µs、25 °C）', en: 't_rr (1 A, 30 V, 100 A/µs, 25 °C)' }, typ: 57, max: 80, unit: 'ns' },
      { name: { zh: 'I_RM（表 4 的条件）', en: 'I_RM (Table 4 conditions)' }, typ: 25, max: 35, unit: 'A' },
    ],
    maxNote: { zh: '**典型值**是大量样品的中间水平，**最大值**是厂家保证的上限。按典型值设计，总有一部分器件不满足要求：$U_F$ 的最大值比典型值大约 50 %，按典型值算，导通损耗要少算约三分之一；漏电流的最大值是典型值的 10 倍。所以损耗、结温要按**最大值**算（手册的损耗公式 $P = 1.60 I_{F(AV)} + 0.012 I_{F(RMS)}^2$ 就是按 150 °C 的最大压降给出的）。', en: '**Typical** is the middle of many samples; **maximum** is guaranteed. Designing to typical leaves some parts failing: max $U_F$ is ~50 % above typical (conduction loss would come out about a third too low), max leakage 10×. Compute loss and temperature from **maximum** values (the datasheet loss formula uses the 150 °C maximum drop).' },
    front: { zh: '首页', en: 'Front page' },
    inTable: { zh: '表格 / 曲线里', en: 'In the tables / curves' },
    condTitle: { zh: '同一只 STTH3012：首页的数与实际工况的数', en: 'Same STTH3012: front page vs real conditions' },
    condRows: [
      {
        name: { zh: '正向压降 U_F', en: 'Forward drop U_F' },
        front: '1.30 V',
        frontCond: { zh: '典型值，150 °C', en: 'typical, 150 °C' },
        real: '2.25 V',
        realCond: { zh: '最大值（30 A，最坏的 25 °C；150 °C 最大 1.95 V）。左边是典型值，口径不同', en: 'maximum (30 A, worst case 25 °C; 1.95 V max at 150 °C). Left is typical: not the same basis' },
      },
      {
        name: { zh: '反向恢复时间 t_rr', en: 'Recovery time t_rr' },
        front: '48 ns',
        frontCond: { zh: '1 A、30 V、200 A/µs、25 °C', en: '1 A, 30 V, 200 A/µs, 25 °C' },
        real: '≈ 320 ns',
        realCond: { zh: '30 A、600 V、200 A/µs、125 °C（图 6）', en: '30 A, 600 V, 200 A/µs, 125 °C (Fig. 6)' },
      },
    ],
    condNote: { zh: '**首页的数往往是最好看的条件**：$U_F$ 1.30 V 是 150 °C 的典型值，而设计要用的是最大值：同为 30 A，25 °C 最大 2.25 V、150 °C 最大 1.95 V（这只硅管在 30 A 时压降随温度下降，并不是所有电流下都这样，1.3）；$t_{rr}$ 48 ns 是 1 A、30 V 的小电流测法，在 30 A、600 V、125 °C 的实际工况下约 320 ns，差了约 7 倍。\n\n**不同厂家的定义也不同**：$I_{F(AV)}$ 有的按占空比 0.5 的方波（ST），有的按 180° 正弦半波（IXYS、Vishay 的整流管），壳温也不一样；$t_{rr}$ 的终点，STTH3012 按手册图 1 取过 $I_{RM}$ 与 $0.1I_{RM}$ 两点的直线外推到零（1.4），也有手册改用 $0.25I_{RM}$ 那一点。比较不同厂家的器件，先把条件对齐。', en: '**Front-page numbers are the best-looking conditions**: 1.30 V is typical at 150 °C, while design needs the maximum: at the same 30 A, max 2.25 V at 25 °C and 1.95 V at 150 °C (this Si diode’s drop falls with temperature at 30 A, not at every current, 1.3). 48 ns is a 1 A, 30 V test; at 30 A, 600 V, 125 °C it is about 320 ns, ~7× longer.\n\n**Definitions differ between makers**: $I_{F(AV)}$ as a 0.5-duty square wave (ST) or a 180° half sine (IXYS, Vishay rectifiers), at different case temperatures; STTH3012 ends $t_{rr}$, per its Fig. 1, by extrapolating the line through $I_{RM}$ and $0.1I_{RM}$ to zero (1.4); others use the $0.25I_{RM}$ point. Align conditions before comparing.' },
    misTitle: { zh: 'STTH3012：表 4 的数值落在 30 A 的曲线上，可表 4 写的条件是 60 A', en: 'STTH3012: Table 4 values sit on the 30 A curves, yet Table 4 says 60 A' },
    misQ: { zh: 'Q_rr（图 7，200 A/µs）', en: 'Q_rr (Fig. 7, 200 A/µs)' },
    misI: { zh: 'I_RM（图 5，200 A/µs）', en: 'I_RM (Fig. 5, 200 A/µs)' },
    misCurve: { zh: '曲线读数', en: 'Curve readings' },
    misTable: { zh: '表 4（标 60 A）', en: 'Table 4 ("60 A")' },
    misX: { zh: 'I_F / A', en: 'I_F / A' },
    misNote: { zh: '表 4 写 $Q_{rr}$ 典型 5.7 µC、$I_{RM}$ 典型 25 A，条件是 $I_F$ = 60 A（2 倍额定）、600 V、200 A/µs、125 °C。可同一份手册的图 7 中，30 A 的曲线在 200 A/µs 处已是约 5.7 µC，按趋势 60 A 时应更大；图 5 中 60 A 的曲线约 30 A，30 A 的曲线约 24.5 A。**表格的两个数都和 30 A 的曲线吻合**，手册没有说明原因。\n\n图上的曲线是典型值，表 4 则同时列有典型值和最大值，曲线替代不了表中保证的最大值（$I_{RM}$ 最大 35 A）；图 5 有 60 A 的曲线可以直接对照，图 7 只有到 30 A 的曲线，30 A 的曲线恰好读到约 5.7 µC，没有 60 A 的曲线可以核对。所以：**课堂和初步估算**，用与工况条件最接近的典型曲线（下面算损耗就按图 7 的曲线取值），再留裕量；**正式定型**时，规格有冲突就向厂家确认。', en: 'Table 4 gives typical $Q_{rr}$ 5.7 µC and $I_{RM}$ 25 A at $I_F$ = 60 A, 600 V, 200 A/µs, 125 °C. Yet Fig. 7’s 30 A curve already reads ~5.7 µC at 200 A/µs, and Fig. 5 reads ~30 A at 60 A and ~24.5 A at 30 A. **Both table values match the 30 A curves**; the datasheet does not say why.\n\nThe curves are typical, while Table 4 lists typical and maximum values, and a curve cannot replace the guaranteed maximum ($I_{RM}$ max 35 A); Fig. 5 has a 60 A curve to compare directly, but Fig. 7 stops at 30 A, whose curve happens to read ~5.7 µC, so there is no 60 A curve to check. So: **for teaching and first estimates**, use the typical curve closest to the operating conditions (the loss estimate below uses Fig. 7) plus margin; **for a final design**, ask the maker when the specs conflict.' },
  },

  rating: {
    partU: { zh: '① 选耐压：母线电压 + 尖峰，留裕量', en: '① Voltage: bus + spikes, with margin' },
    bus: { zh: '母线电压 U_d', en: 'Bus U_d' },
    rated: { zh: 'STTH3012 的 U_RRM', en: 'STTH3012 U_RRM' },
    margin: { zh: '裕量：关断尖峰、母线波动、宇宙射线', en: 'Margin: spikes, bus swings, cosmic rays' },
    ratio: { zh: 'U_RRM / U_d', en: 'U_RRM / U_d' },
    cls: {
      ample: { zh: '2 倍以上：裕量充足', en: '≥ 2×: ample' },
      dc: { zh: '1.5–2 倍：直流母线的常见取法，尖峰要靠低电感布线和吸收电路控制', en: '1.5–2×: common for DC buses; keep spikes down by low-inductance layout and snubbers' },
      tight: { zh: '不到 1.5 倍：裕量偏小，一般不这样选', en: '< 1.5×: too little margin' },
      over: { zh: '母线电压已到或超过额定值，没有给尖峰留任何裕量，不能用', en: 'At or above the rating: no margin for spikes, not allowed' },
    },
    examples: { zh: '常见搭配', en: 'Typical pairings' },
    exRows: [
      { app: { zh: '400 V 电网整流后的母线（约 540–600 V）', en: '400 V mains rectified (≈540–600 V)' }, dev: '1200 V', k: '≈ 2' },
      { app: { zh: '800 V 电动汽车平台', en: '800 V EV platform' }, dev: '1200 V', k: '≈ 1.5' },
      { app: { zh: '400 V 电网直接整流（峰值约 565 V，有浪涌）', en: '400 V mains rectifier (565 V peak, surges)' }, dev: '1200–1600 V', k: '2–3' },
    ],
    noteU: { zh: '二极管关断时承受的反压 = 母线电压 + 关断尖峰（杂散电感 × 电流变化率，1.4）。**2–3 倍**的裕量主要针对电网整流（电网有浪涌、换相过电压）；直流母线电压稳定、尖峰可控，工程上常用约 **1.5–2 倍**：600 V 母线配 1200 V 器件，正是 1.1 一开始提到的"1200 V"的来历。裕量取值是工程经验，不是标准规定。', en: 'Reverse voltage at turn-off = bus + spike (stray inductance × di/dt, 1.4). **2–3×** is mainly for mains rectifiers (surges, commutation); DC buses are stable and spikes controllable, so about **1.5–2×** is common: a 600 V bus with a 1200 V device, the origin of 1.1’s "1200 V". These margins are practice, not a standard.' },
    partI: { zh: '② 选电流：先看手册的电流按什么波形定义', en: '② Current: check how the rating is defined' },
    load: { zh: '幅值 I', en: 'Amplitude I' },
    duty: { zh: '导通比例 δ', en: 'Duty δ' },
    wave: { zh: '二极管电流（方波，δ = 二极管导通时间 / 周期）', en: 'Diode current (square wave, δ = on-time / period)' },
    avg: { zh: '平均值 I·δ', en: 'Average I·δ' },
    rms: { zh: '有效值 I·√δ', en: 'RMS I·√δ' },
    t: { zh: '时间（两个周期）', en: 'Time (two periods)' },
    checkHead: [
      { zh: '对照', en: 'Check' },
      { zh: '本例', en: 'Here' },
      { zh: 'STTH3012', en: 'STTH3012' },
      { zh: '结论', en: 'Result' },
    ],
    chkAvg: { zh: '平均值 vs I_F(AV)（δ = 0.5 方波，T_C 135 °C，DO-247 LL）', en: 'Average vs I_F(AV) (0.5 square, T_C 135 °C, DO-247 LL)' },
    chkRms: { zh: '有效值 vs I_F(RMS)', en: 'RMS vs I_F(RMS)' },
    chkSine: { zh: '若另一型号按正弦半波定义：(1.5–2)·I_rms/1.57', en: 'If another part is rated as half sine: (1.5–2)·I_rms/1.57' },
    ok: { zh: '额定值初筛够', en: 'Passes rating check' },
    no: { zh: '额定值初筛不够', en: 'Fails rating check' },
    sameWave: { zh: '波形相同，可直接比', en: 'Same waveform: compare directly' },
    diffWave: { zh: 'δ ≠ 0.5，波形不同，不能直接比，用结温核算', en: 'δ ≠ 0.5: different waveform; check by T_j' },
    sineNeed: { zh: '需要的额定值', en: 'rating needed' },
    noteI: { zh: '**电流额定值都带着波形和壳温**，要按具体型号看：STTH3012 的 $I_{F(AV)}$ 按占空比 0.5 的方波给出，滑块默认的 δ = 0.5 与它相同，这时可以直接比（δ 改了，波形就不同了）；同是 ST 的 SiC 肖特基 STPSC20H12 按直流给出，IXYS 等整流管按 180° 正弦半波给出。波形不同时，常用**有效值相等**做初选：实际电流的有效值 ÷ 1.57（正弦半波的波形系数）得到有效值相同的正弦半波平均值，再乘 1.5–2 倍裕量（1.57 只用于正弦半波；按直流定义的额定值，波形系数是 1，直接拿有效值比）。有效值相等只让 $r_T I_{F(RMS)}^2$ 一项相等，平均电流不同，$U_{TO}I_{F(AV)}$ 一项并不相等，所以它只能初选，**最后要用两项导通损耗和结温核算**（下一步）。', en: '**Current ratings carry a waveform and case temperature**; check each part: STTH3012 rates $I_{F(AV)}$ as a 0.5-duty square wave, the same as the default δ = 0.5, so then compare directly (change δ and the waveform differs); ST’s SiC STPSC20H12 is rated in DC, IXYS rectifiers as a 180° half sine. For different waveforms, **equal RMS** is a common first pick: RMS ÷ 1.57 gives the half-sine average with the same RMS, times 1.5–2 margin (1.57 is for half-sine only; for a DC rating the form factor is 1, so compare the RMS directly). Equal RMS only matches $r_T I_{F(RMS)}^2$, not $U_{TO}I_{F(AV)}$, so it is a first pick; **finish with both conduction terms and a junction-temperature check** (next step).' },
  },

  loss: {
    ex: { zh: '例子：斩波电路的续流二极管。母线 600 V，电流 20 A 方波（δ = 0.5：平均 10 A、有效值 14.1 A），IGBT 开通时 dI_F/dt ≈ 200 A/µs，壳温 100 °C', en: 'Example: chopper freewheeling diode. 600 V bus, 20 A square wave (δ = 0.5: 10 A avg, 14.1 A RMS), dI_F/dt ≈ 200 A/µs at IGBT turn-on, case 100 °C' },
    f: { zh: '开关频率 f', en: 'Switching frequency f' },
    cond: { zh: '导通损耗', en: 'Conduction' },
    rec: { zh: '恢复损耗', en: 'Recovery' },
    recRange: { zh: 'STTH3012 总损耗的估算范围（恢复损耗按 k = 0.5–0.7 计算）', en: 'STTH3012 total loss estimate range (recovery loss with k = 0.5–0.7)' },
    tj: { zh: '结温', en: 'Junction temp.' },
    over: { zh: '超过 T_jmax！', en: 'Above T_jmax!' },
    maybe: { zh: '可能超过 T_jmax', en: 'May exceed T_jmax' },
    plotTitle: { zh: '二极管的总损耗随开关频率', en: 'Total diode loss vs frequency' },
    plotX: { zh: '开关频率 f / kHz（对数）', en: 'Frequency f / kHz (log)' },
    plotY: { zh: '损耗 / W', en: 'Loss / W' },
    tjLine: { zh: 'STTH3012 结温到 175 °C 的损耗 {s} W（STPSC20H12 为 {c} W，远在图中平线之上）', en: 'STTH3012 loss at T_j = 175 °C: {s} W (STPSC20H12: {c} W, far above its flat line)' },
    steps: [
      { zh: '导通损耗（手册公式）', en: 'Conduction (datasheet formula)' },
      { zh: '每次关断的电荷', en: 'Charge per turn-off' },
      { zh: '恢复损耗（二极管内）', en: 'Recovery loss (in diode)' },
      { zh: '反向损耗（按手册最大漏电流估）', en: 'Reverse loss (from max leakage)' },
      { zh: '总损耗', en: 'Total' },
      { zh: '结温 T_C + P·R_th(j-c)', en: 'T_j = T_C + P·R_th(j-c)' },
      { zh: '开关管每次开通多承受', en: 'Extra at each switch turn-on' },
    ],
    qrr: { zh: 'Q_rr ≈ {q} µC（图 7 插值，20 A）', en: 'Q_rr ≈ {q} µC (Fig. 7, 20 A)' },
    qc: { zh: 'Q_Cj ≈ 0.11 µC（图 9，600 V）', en: 'Q_Cj ≈ 0.11 µC (Fig. 9, 600 V)' },
    recSic: { zh: '无反向恢复；电容充电的损耗很小，本例不计', en: 'No recovery; small capacitive loss not counted' },
    extraStth: { zh: 'I_RM ≈ {i} A（图 5）与 Q_rr', en: 'I_RM ≈ {i} A (Fig. 5) and Q_rr' },
    extraSic: { zh: '只有电容充电电流（Q_Cj 约为 Q_rr 的 1/40）', en: 'Only the capacitive charge (Q_Cj ≈ Q_rr/40)' },
    limit: { zh: '按 k = 0.7（0.5），STTH3012 在约 {a}（{b}）kHz 时结温到 175 °C。这是把 Q_rr 和漏电流固定在 125 °C 的手册值算出的估算交点；手册没有 125 °C 以上的 Q_rr 数据，更高结温下的实际情况要看厂家的高温数据或实测。', en: 'With k = 0.7 (0.5), STTH3012 reaches 175 °C at about {a} ({b}) kHz, an estimate with Q_rr and leakage fixed at their 125 °C datasheet values; the datasheet gives no Q_rr above 125 °C, so the real behaviour needs high-temperature data or measurement.' },
    note: { zh: '**看频率滑块**：硅超快恢复二极管的导通损耗不随频率变，恢复损耗随频率**成正比**增大：20 kHz 时已超过导通损耗，按固定 125 °C 参数估算，几十 kHz 就到结温上限（只是估算交点，见滑块下的说明）；而且它的 $I_{RM}$ 和 $Q_{rr}$ 还会加到开关管上（1.4），开关管的开通损耗也跟着增大。SiC 肖特基没有反向恢复，本例的估算里只计它的导通损耗和反向损耗，所以结温线是平的；它关断时给结电容充电（600 V 时约 0.11 µC，约为 Q_rr 的 1/40），这部分开关损耗很小，本例没有计入。\n\n**导通损耗反而是 SiC 大约 4 W**：按两份手册的公式，STTH3012 是 1.60 × 10 + 0.012 × 14.1² ≈ 18.4 W，STPSC20H12 是 1.07 × 10 + 0.059 × 14.1² ≈ 22.5 W，差别主要来自斜率电阻（0.059 Ω 对 0.012 Ω）：两个公式都按 150 °C 的最大压降拟合，而 STPSC20H12 在本例的 20 A 下压降随温度上升（手册表 3：25 °C 典型 1.35 V，150 °C 典型 1.75 V）。换别的型号，要按它在实际电流和结温下的压降重算。', en: '**Move the slider**: the Si diode’s conduction loss is fixed while recovery loss grows **in proportion** to f: above conduction loss at 20 kHz and, estimated with fixed 125 °C parameters, at the temperature limit at a few tens of kHz (an estimate only, see the note under the bars); its $I_{RM}$ and $Q_{rr}$ also load the switch (1.4). The SiC Schottky has no reverse recovery; this estimate counts only its conduction and reverse losses, so its line is flat. Charging its junction capacitance (≈0.11 µC at 600 V, ≈Q_rr/40) costs a small switching loss not counted here.\n\n**SiC conduction loss is about 4 W higher**: by the two formulas, 1.60 × 10 + 0.012 × 14.1² ≈ 18.4 W vs 1.07 × 10 + 0.059 × 14.1² ≈ 22.5 W, mainly from the slope resistance (0.059 Ω vs 0.012 Ω): both formulas fit the 150 °C maximum drop, and at this example’s 20 A the STPSC20H12 drop rises with temperature (Table 3: typical 1.35 V at 25 °C, 1.75 V at 150 °C). For another part, recompute from its drop at the real current and temperature.' },
  },

  choose: {
    title: { zh: '按开关频率和电压选类型（大致范围，没有严格分界）', en: 'Choose by frequency and voltage (rough ranges)' },
    x: { zh: '开关频率（对数）', en: 'Switching frequency (log)' },
    y: { zh: '反向电压等级（对数）', en: 'Voltage class (log)' },
    pick: { zh: '点一个区域', en: 'Click a region' },
    ex: { zh: '例：', en: 'e.g. ' },
    rules: { zh: '选型原则（工程上的通行做法，不是标准规定）', en: 'Selection rules (common practice, not a standard)' },
    ruleHead: [
      { zh: '项目', en: 'Item' },
      { zh: '原则', en: 'Rule' },
    ],
    ruleRows: [
      { k: { zh: '耐压 U_RRM', en: 'Voltage U_RRM' }, v: { zh: '电网整流取最大反向峰值电压的 2–3 倍；直流母线常用约 1.5–2 倍（第 3 步）', en: 'Mains: 2–3× peak reverse voltage; DC bus: ~1.5–2× (step 3)' } },
      { k: { zh: '电流', en: 'Current' }, v: { zh: '先看该型号额定值的波形与壳温；相同就直接比，不同就按有效值相等初选并留 1.5–2 倍，再用损耗核算（第 3、4 步）', en: 'Check the part’s rating waveform and case temperature; otherwise equal-RMS as a first pick with 1.5–2×, then check losses (steps 3, 4)' } },
      { k: { zh: '结温', en: 'Junction temp.' }, v: { zh: '最恶劣工况下 T_J 低于 T_jmax 并留裕量；高频时计入恢复损耗（第 4 步）', en: 'Worst case T_J below T_jmax with margin; include recovery loss at high f (step 4)' } },
      { k: { zh: '类型', en: 'Type' }, v: { zh: '按开关频率和电压等级（上图）', en: 'By frequency and voltage (above)' } },
      { k: { zh: '并联', en: 'Paralleling' }, v: { zh: '选正温度系数（或交点低于工作电流）的器件（1.3、1.7）', en: 'Positive temperature coefficient at the working current (1.3, 1.7)' } },
    ],
  },
}

/** 选型图的区域：f、u 为对数坐标下的范围（Hz、V），只是大致范围 */
export interface ChooseZone {
  key: string
  name: BiText
  f: [number, number]
  u: [number, number]
  why: BiText
  ex: string
}

export const ZONES: ChooseZone[] = [
  {
    key: 'rect',
    name: { zh: '普通整流二极管', en: 'Rectifier diodes' },
    f: [30, 500],
    u: [100, 6000],
    why: { zh: '工频（50/60 Hz）整流：每只二极管一秒只关断 50 或 60 次，恢复损耗可以忽略，要的是**压降低、浪涌能力强、便宜**。寿命长，存储电荷多，不能用在高频。', en: 'Mains rectification: each diode turns off only 50 or 60 times per second, recovery loss negligible; wanted: **low drop, surge capability, low cost**. Long lifetime, much stored charge: not for high frequency.' },
    ex: 'STBR3012（1200 V，30 A、25 °C 时 U_F 最大 1.3 V）',
  },
  {
    key: 'fast',
    name: { zh: '快恢复 / 超快恢复二极管', en: 'Fast / ultrafast diodes' },
    f: [1e3, 1e5],
    u: [200, 3300],
    why: { zh: '几 kHz 到几十 kHz 的斩波、逆变电路里续流：用寿命控制减少存储电荷，并做软恢复设计（1.5）。频率越高，恢复损耗越大（第 4 步）。', en: 'Freewheeling in choppers and inverters from a few to tens of kHz: lifetime control plus soft recovery design (1.5). Recovery loss grows with f (step 4).' },
    ex: 'STTH3012（1200 V / 30 A，超快、软恢复）',
  },
  {
    key: 'sky',
    name: { zh: '硅肖特基二极管', en: 'Si Schottky diodes' },
    f: [1e4, 1e6],
    u: [15, 200],
    why: { zh: '200 V 以下的高频整流（开关电源次级、低压 DC-DC）：没有反向恢复、压降低；代价是漏电流大、耐压上不去（1.6）。', en: 'High-frequency rectification below 200 V (SMPS secondaries, low-voltage DC-DC): no recovery, low drop; leakage is high and voltage is limited (1.6).' },
    ex: 'STPS60SM200C（200 V，每只二极管 30 A、25 °C 时 U_F 典型 0.79 V）',
  },
  {
    key: 'sic',
    name: { zh: 'SiC 肖特基二极管', en: 'SiC Schottky diodes' },
    f: [1e4, 1e6],
    u: [600, 1700],
    why: { zh: '600 V 以上、开关频率高、追求效率：没有反向恢复，开关管也轻松（1.7）。代价是价格高；额定电流附近压降随温度上升（小电流时可能相反，温度系数要按候选器件的工作电流核对，1.7）。光伏逆变器、PFC、充电机大量采用。', en: 'Above 600 V at high frequency where efficiency matters: no recovery, easier on the switch (1.7). Costs more; near rated current the drop rises when hot (it may fall at low current, so check the coefficient at the working current, 1.7). Solar inverters, PFC, chargers.' },
    ex: 'STPSC20H12（1200 V / 20 A）',
  },
]

// 1.8 数据手册与选型（2026-11-28 按分镜稿的 6 步合并为 5 步：选耐压与选电流并成一步）
import type { Section } from './types'

export const S18: Section = {
  id: '1.8',
  title: { zh: '数据手册与选型', en: 'Datasheets and selection' },
  bridge: {
    prev: { zh: '1.3、1.4 把静态参数和动态参数逐个讲过，1.5–1.7 比较了快恢复、肖特基、SiC 肖特基几类二极管。' },
    here: { zh: '不再重复定义，改为实操：拿一份真实的 1200 V 数据手册（ST STTH3012），看懂它的结构和"陷阱"；再用一个斩波电路的例子，走一遍**选耐压 → 选电流 → 算损耗与结温 → 选类型**。' },
    next: { zh: '功率二极管是**不可控**器件：它什么时候导通、关断，全由电路决定。下一章开始讲**可控**的器件。' },
  },
  oneLiner: {
    zh: '读数据手册，先看清典型值与最大值、每个参数的测试条件；选型时按裕量选耐压，按手册电流的定义选电流，再用损耗和热阻核算结温（高频时别忘了恢复损耗），最后按开关频率和电压选类型。',
  },
  analogy: [
    { zh: '**体检报告要看条件**：跑完步测的心率和静坐时测的不能比；同一份手册里，48 ns 是 1 A 测的，320 ns 是 30 A、600 V、125 °C 测的。' },
    { zh: '**过桥的车不能刚好等于限重**：限重牌本身已比桥的极限低（那是厂家的裕量，1.3），用的人还要再留一份（选型的裕量）。' },
  ],
  plain: [
    { zh: '**手册的结构**：首页（是什么器件）→ 绝对最大额定值（不能超过什么）→ 热参数 → 静态、动态电气特性（在什么条件下表现如何）→ 特性曲线（实际工况的数）→ 封装。额定值与特性值的区别在 1.3 讲过。' },
    { zh: '**首页的数最"好看"**：STTH3012 首页写 $U_F$ 典型 1.30 V、$t_{rr}$ 典型 48 ns。前者是 150 °C 的典型值，而设计要按最大值：同为 30 A，25 °C 最大 2.25 V、150 °C 最大 1.95 V；后者是 1 A、30 V 测的，在 30 A、600 V、125 °C 的实际工况下约 320 ns（图 6）。真正决定损耗的，是后面表格和曲线里接近实际工况的数据。' },
    { zh: '**典型值与最大值**：典型值是大量样品的中间水平，最大值是厂家保证的上限。设计要按最大值，否则总有一部分器件不满足要求。STTH3012 的 $U_F$ 在 125 °C 时典型 1.35 V、最大 2.05 V，差了约 50 %。' },
    { zh: '**手册也会自相矛盾**：STTH3012 表 4 的 $Q_{rr}$、$I_{RM}$ 标的是 60 A，数值却和 30 A 的曲线吻合。课堂和初步估算可以用与工况条件最接近的典型曲线，再留裕量；正式定型时，规格有冲突就向厂家确认。' },
    { zh: '**耐压**：二极管关断时承受的反压 = 母线电压 + 关断尖峰，还有电网波动。2–3 倍的裕量主要针对电网整流；直流母线场合常用约 1.5–2 倍：600 V 母线配 1200 V 器件，这就是 1.1 一开始提到的"1200 V"的来历。' },
    { zh: '**电流**：先看手册的电流额定值按什么波形定义。和实际波形相同就直接比；波形不同（如按正弦半波或直流定义），常按有效值相等初选：对按正弦半波定义的额定值，实际电流的有效值除以 1.57（正弦半波的波形系数），得到有效值相同的正弦半波平均值，再乘 1.5–2 倍裕量；按直流定义的，波形系数是 1，直接拿有效值比。有效值相等只让 $r_T I^2$ 一项相等，所以最后都要用两项导通损耗和结温核算。' },
    { zh: '**别忘了恢复损耗**：工频整流时二极管的损耗几乎都是导通损耗；在几十 kHz 的斩波、逆变电路里，硅快恢复二极管的恢复损耗随频率成正比增大，20 kHz 时已比导通损耗大，还会增大开关管的开通损耗。高频下要专门核算，必要时换成没有反向恢复的 SiC 肖特基。本节的估算把 $Q_{rr}$、漏电流固定在 125 °C 的手册值；手册没有更高结温下的 $Q_{rr}$，那里的实际损耗要看厂家的高温数据或实测。' },
    { zh: '**最后用结温把关**：总损耗 × 结–壳热阻 + 壳温 = 结温，最恶劣工况下仍要低于 $T_{jmax}$ 并留裕量。散热器和壳温要另外计算，本节的例子假定壳温已保持在 100 °C。' },
  ],
  deep: {
    text: [],
    core: [
      {
        tex: 'P = U_{TO}\\,I_{F(AV)} + r_T\\,I_{F(RMS)}^{2} + E_{rec}\\,f + P_R,\\qquad T_J = T_C + P\\,R_{th(j\\text{-}c)}',
        note: { zh: '前两项是导通损耗（1.3 的直线近似，手册直接给出系数：STTH3012 为 1.60 V、0.012 Ω，STPSC20H12 为 1.07 V、0.059 Ω，都按 150 °C 的最大压降拟合）；E_rec f 是恢复损耗；P_R = U_R I_R ×（承受反压的时间比例）是反向损耗，硅快恢复二极管可忽略，肖特基在高温下要计入。' },
      },
      {
        tex: 'E_{rec} \\approx k\\,Q_{rr}\\,U_d,\\qquad k \\approx 0.5\\text{–}0.7',
        note: { zh: '不是标准公式：ST 的二极管手册不给 E_rec，这里用 Q_rr 粗估。k 取 0.5–0.7 的依据：Infineon FF450R12KE4_E 模块手册 125 °C 时 35 mJ /（80 µC × 600 V）≈ 0.73，25 °C 时也约 0.72。正式设计以厂家的 E_rec 数据或实测为准。' },
      },
    ],
    ext: [
      {
        tex: 'I_{avg} = \\delta I,\\qquad I_{rms} = \\sqrt{\\delta}\\,I,\\qquad I_{F(AV)} \\geq (1.5\\text{–}2)\\,\\dfrac{I_{rms}}{1.57}',
        note: { zh: '幅值 I、导通比例 δ 的方波。1.57 = π/2 是正弦半波的波形系数（有效值 / 平均值）；后一式只用于按正弦半波定义的额定值。' },
      },
    ],
    extText: [
      { zh: '**瞬态热阻抗**：上面只算平均结温。开关频率较低（例如工频）时，结温在一个周期内有明显波动，要用手册的瞬态热阻抗曲线 $Z_{th}$（STTH3012 图 4）核算峰值结温，这里不展开。' },
      { zh: '**SiC 的电容电荷去哪了**：SiC 肖特基关断时只给结电容充电（600 V 时约 0.11 µC），电荷只有 $Q_{rr}$ 的约 1/40，带来的开关损耗很小；本节的估算没有计入它（这部分能量在二极管和开关管之间怎样分配，要看具体电路，这里不展开）。' },
    ],
  },
  notes: [
    { zh: '**数据手册**：ST STTH3012（DS4653 Rev 3，2023-12）、STPSC20H12（DS11651 Rev 6，2024-07），2026-11-28 从 ST 官网重新下载核对。版面按手册结构重新排版，没有直接搬用原件。标"≈"的是从手册曲线上读出的近似值（精度约一个小格）。' },
    { zh: '**例子的取值**：两只管子都取 DO-247 LL 封装的热阻最大值（0.53、0.55 °C/W）；STTH3012 的 $Q_{rr}$ 按图 7（600 V、125 °C、200 A/µs）在 15 A 与 30 A 两条曲线之间线性插值到 20 A（约 4.6 µC）；结温约 125–130 °C，与图 7 的 125 °C 相符。反向损耗按手册最大漏电流（1200 V 时测）× 600 V × 截止比例 0.5 估算。$Q_{rr}$ 与漏电流都固定在 125 °C（SiC 为 150 °C）的手册值，不随算出的结温迭代（STTH3012 图 9 只给到 125 °C）。恢复损耗为估算（$k$ = 0.5–0.7），图中用范围表示。' },
    { zh: '**额定电流的条件不同**：STTH3012 的 $I_{F(AV)}$ 30 A 是 δ = 0.5 方波、壳温 135 °C（DO-247 LL）；STPSC20H12 的 20 A 是直流、壳温 150 °C。比较不同器件时要按损耗和结温比，不能只比额定电流。' },
    { zh: '**选型的裕量**（2–3 倍、1.5–2 倍）是工程上的常用经验，不是标准规定，不同场合可以不同。选型图的各区域只是大致范围，没有严格分界。' },
  ],
  steps: [
    {
      id: 'layout',
      title: { zh: '数据手册长什么样', en: 'What a datasheet looks like' },
      caption: { zh: '按 STTH3012 手册的结构重新排出的版面，按颜色标出对应 1.3（静态）、1.4（动态）的哪些参数。**点一块**，看它用来做什么，还可以跳回讲过它的那一步。', en: 'The STTH3012 datasheet re-drawn by its structure; colours show which parameters 1.3 (static) and 1.4 (dynamic) covered. **Click a block** to see what it is for, and jump back to the step that explained it.' },
      mode: 'dsLayout',
      tools: [],
      charts: [],
      mascot: {
        electron: { mood: 'worried', say: { zh: '一份手册十几页，从哪儿看起？' } },
        hole: { mood: 'calm', say: { zh: '先看额定值，再看特性值和曲线。' } },
      },
    },
    {
      id: 'traps',
      title: { zh: '读手册的三个要点', en: 'Three points when reading' },
      caption: { zh: '三张标签卡：① 典型值不等于最大值；② 首页的数要看测试条件；③ 手册的表格与曲线对不上时怎么办。数值都取自同一份 STTH3012 手册。', en: 'Three cards: ① typical is not maximum; ② check the conditions behind front-page numbers; ③ what to do when the tables and curves disagree. All from the STTH3012 datasheet.' },
      mode: 'dsTraps',
      tools: [],
      charts: [],
      mascot: {
        electron: { mood: 'excited', say: { zh: '48 ns 原来是 1 A 测的！' } },
        hole: { mood: 'calm', say: { zh: '看条件、看最大值，别被首页骗了。' } },
      },
    },
    {
      id: 'rating',
      title: { zh: '选耐压与选电流', en: 'Choosing voltage and current' },
      caption: { zh: '例子：斩波电路的续流二极管。① 拖动**母线电压**，看 1200 V 的 STTH3012 留了多少裕量；② 拖动二极管电流的**幅值**和**导通比例**，算平均值、有效值，与手册的电流额定值对照。', en: 'Example: a chopper freewheeling diode. ① Drag the **bus voltage** to see the margin of the 1200 V STTH3012; ② drag the current **amplitude** and **conduction fraction**, compute average and RMS, and compare with the current ratings.' },
      mode: 'dsRating',
      tools: [],
      charts: [],
      mascot: {
        electron: { mood: 'worried', say: { zh: '600 V 的电路要用 1200 V 的管子？' } },
        hole: { mood: 'calm', say: { zh: '还有尖峰和波动，留足裕量。' } },
      },
    },
    {
      id: 'loss',
      title: { zh: '算损耗与结温', en: 'Loss and junction temperature' },
      caption: { zh: '同一个例子（600 V、20 A 方波、200 A/µs、壳温 100 °C），比较硅超快恢复 **STTH3012** 与 SiC 肖特基 **STPSC20H12**。拖动**开关频率**：硅管的恢复损耗随频率成正比增大，SiC 管几乎不变。', en: 'Same example (600 V, 20 A square wave, 200 A/µs, case 100 °C): Si ultrafast **STTH3012** vs SiC Schottky **STPSC20H12**. Drag the **frequency**: the Si diode’s recovery loss grows in proportion; the SiC one hardly changes.' },
      mode: 'dsLoss',
      tools: [],
      charts: [],
      mascot: {
        electron: { mood: 'worried', say: { zh: '20 kHz 时，恢复损耗比导通损耗还大！' } },
        hole: { mood: 'happy', say: { zh: '换成 SiC，没有反向恢复，频率高也不怕。' } },
      },
    },
    {
      id: 'choose',
      title: { zh: '选类型', en: 'Choosing the type' },
      caption: { zh: '按开关频率和电压等级，四类二极管大致各占一片。**点一个区域**，看为什么这样选、举什么例子；下方是本章的选型原则。', en: 'By switching frequency and voltage, the four diode types each cover a rough region. **Click a region** for the reason and an example; the selection rules are below.' },
      mode: 'dsChoose',
      tools: [],
      charts: [],
      mascot: {
        electron: { mood: 'calm', say: { zh: '工频、高频、低压、高压，各有各的选法。' } },
        hole: { mood: 'happy', say: { zh: '没有万能的二极管。' } },
      },
    },
  ],
}

// 1.5 快恢复二极管的界面文字：寿命滑块、折中曲线、复合中心、寿命控制方法、软恢复的分布与分类表
import type { BiText } from '../../../app/settings'

export const UI_FAST = {
  tau: { zh: '少子寿命 τ', en: 'Lifetime τ' },
  ref: { zh: '示例 PiN', en: 'example PiN' },
  plasma: { zh: '30 A 导通时 N⁻ 区里的载流子', en: 'Carriers in N⁻ at 30 A' },
  plasmaHint: { zh: '电子 = 空穴，由模型算出', en: 'Electrons = holes, from the model' },
  trade: { zh: '折中曲线：存储电荷 Q_F 越少，正向压降 U_F 越大', en: 'Trade-off: less stored charge Q_F, higher U_F' },
  tradeX: { zh: '存储电荷 Q_F / µC（对数）', en: 'Stored charge Q_F / µC (log)' },
  tradeY: { zh: 'U_F / V（30 A、25 °C）', en: 'U_F / V (30 A, 25 °C)' },
  stbr: { zh: 'STBR3012 整流管 最大 1.3 V', en: 'STBR3012 rectifier max 1.3 V' },
  stth: { zh: 'STTH3012 超快 最大 2.25 V', en: 'STTH3012 ultrafast max 2.25 V' },
  off: { zh: '关断波形（手册的测法：500 A/µs、600 V）；虚线是示例 PiN（τ = 0.2 µs）', en: 'Turn-off (datasheet method: 500 A/µs, 600 V); dashed: example PiN (τ = 0.2 µs)' },
  rowHead: [
    { zh: 'τ', en: 'τ' },
    { zh: 'U_F', en: 'U_F' },
    { zh: 'Q_F', en: 'Q_F' },
    { zh: 'Q_rr', en: 'Q_rr' },
    { zh: 't_a', en: 't_a' },
    { zh: 't_b', en: 't_b' },
    { zh: '软度 S', en: 'Softness S' },
  ],
  fastSoftTitle: { zh: '注意："快"不等于"硬"', en: 'Note: "fast" is not the same as "snappy"' },
  fastSoft: {
    zh: '**拖动寿命调的是"快慢"，不是"软硬"**。\n- **快慢**看存了**多少**载流子：寿命越短，存得越少，$Q_{rr}$、$I_{RM}$ 越小，$t_a$ 越短（关得快）。\n- **软硬**看载流子**存在哪里**、最后怎样回零，用软度 $S = t_b/t_a$ 衡量：$S$ 小于 1 就偏硬。\n- 上表五档的软度都小于 0.6，**全是硬恢复**；而且寿命越短，软度反而越小（0.53 → 0.10）：只缩短寿命，二极管会**又快又硬**。这正是早期快恢复二极管的毛病。\n- 所以现在的快恢复二极管在缩短寿命的同时，还要专门做**软恢复设计**（第 3 步），做到**又快又软**。STTH3012 手册首页写的就是 "Ultrafast, soft recovery"，软度约 1.2（500 A/µs）。',
    en: '**The lifetime slider sets "fast or slow", not "soft or snappy"**.\n- **Speed** depends on **how much** charge is stored: shorter lifetime, less charge, smaller $Q_{rr}$ and $I_{RM}$, shorter $t_a$.\n- **Softness** depends on **where** the charge sits and how the current returns to zero, measured by $S = t_b/t_a$; below 1 is snappy.\n- All five settings above have $S$ < 0.6, **all snappy**; and the shorter the lifetime, the smaller $S$ (0.53 → 0.10): shortening lifetime alone makes a diode **fast and snappy**, the flaw of early fast diodes.\n- So modern fast diodes add a **soft-recovery design** (step 3) to be **fast and soft**. STTH3012’s datasheet says "Ultrafast, soft recovery", softness about 1.2 at 500 A/µs.',
  },
  now: { zh: '当前', en: 'Now' },
  tradeNote: {
    zh: '**拐点**：τ 从 2 µs 缩到 0.5 µs，存储电荷减为 1/4，$U_F$ 只增大约 0.1 V；再缩到 0.2 µs，又减一半多，$U_F$ 增大约 0.5 V；缩到 0.1 µs，$U_F$ 猛增到 3.6 V。拐点在 $W_{N^-}/(2L_a)$ 约为 2–3 处：双极扩散长度 $L_a = \\sqrt{D_a\\tau}$ 短于 N⁻ 区厚度的一半以后，载流子还没扩散到 N⁻ 区中间就复合掉了，中间"淹"不满。',
    en: '**The knee**: from 2 µs to 0.5 µs the stored charge drops to 1/4 while $U_F$ rises only about 0.1 V; at 0.2 µs it halves again and $U_F$ rises about 0.5 V; at 0.1 µs $U_F$ jumps to 3.6 V. The knee is where $W_{N^-}/(2L_a)$ ≈ 2–3: once $L_a = \\sqrt{D_a\\tau}$ is shorter than half the N⁻ width, carriers recombine before reaching the middle, which is no longer flooded.',
  },
  center: {
    title: { zh: '回到第 0 章的教室：过道里的同学怎样坐回空座位', en: 'Back to the chapter-0 classroom: how a student in the aisle gets back to a seat' },
    aisle: { zh: '过道', en: 'Aisle' },
    emptySeat: { zh: '空座位（空穴）', en: 'Empty seat (hole)' },
    walker: { zh: '自由电子', en: 'Free electron' },
    chairs: { zh: '过道里的折叠椅', en: 'Folding chairs in the aisle' },
    stages: [
      { zh: '同学在过道里走（自由电子在跑）。', en: 'The student walks in the aisle (a free electron moving).' },
      { zh: '先坐上一把折叠椅（被复合中心抓住）。', en: 'First sits on a folding chair (captured by a centre).' },
      { zh: '再从折叠椅坐回空座位（与空穴复合）。', en: 'Then moves from the chair to an empty seat (recombines with a hole).' },
      { zh: '坐好了：过道里少了一个人，也少了一个空座位（一对电子–空穴消失）。', en: 'Seated: one fewer in the aisle and one fewer empty seat (a pair is gone).' },
    ],
    tauNotes: [
      { zh: '没有折叠椅：要在过道里逛很久才碰巧坐回空座位，寿命很长（像普通整流管，几到几十微秒）。', en: 'No chairs: a long wander before finding a seat; long lifetime (like a rectifier, µs to tens of µs).' },
      { zh: '少量折叠椅：寿命缩短到微秒量级。', en: 'A few chairs: lifetime down to about a microsecond.' },
      { zh: '示例 PiN 的档次：寿命约 0.2 µs（快恢复二极管）。', en: 'The example PiN: about 0.2 µs (a fast diode).' },
      { zh: '更多折叠椅：寿命更短，关得更快，可正向压降也更大（第 1 步的折中）。', en: 'More chairs: shorter lifetime, faster, but higher forward drop (the trade-off of step 1).' },
      { zh: '太多了：寿命只有十几纳秒，N⁻ 区"淹"不起来，压降会非常大，不能这样做。', en: 'Too many: only ~10 ns; N⁻ cannot be flooded and the drop becomes huge. Not usable.' },
    ],
    plain: {
      zh: '**寿命是什么**：第 0 章说过，过道里的同学（自由电子）早晚会坐回一个空座位（空穴），两个一起消失，这叫复合。同学平均能在过道里逛多久，就是**寿命**。\n\n**为什么硅里寿命长**：很纯的硅里，过道里的同学要碰巧遇上空座位才能坐回去，平均要逛很久（几到几十微秒），所以导通时 N⁻ 区存了很多载流子，关断时要抽好久。\n\n**折叠椅就是复合中心**：工厂有意在硅里放进极少量的"折叠椅"。同学走着走着就先坐上一把折叠椅，再从折叠椅换到旁边的空座位，**两步都很近**，比满教室找空座位快得多。折叠椅越多，寿命越短，存的载流子越少，二极管关得越快。',
      en: '**What lifetime is**: as in chapter 0, a student in the aisle (free electron) sooner or later sits back in an empty seat (hole) and both disappear: recombination. How long a student wanders on average is the **lifetime**.\n\n**Why it is long in pure silicon**: the student must happen to meet an empty seat, which takes a long time (µs to tens of µs), so N⁻ stores a lot of charge and turn-off is slow.\n\n**Folding chairs are recombination centres**: the factory puts a tiny number of "folding chairs" into the silicon. The student first sits on a chair, then moves to a nearby empty seat; **both steps are short**, much faster than searching the whole room. More chairs, shorter lifetime, less stored charge, faster turn-off.',
    },
    tradeoff: {
      zh: '**折叠椅也有副作用**：\n- 导通时：载流子还没走到 N⁻ 区中间就"坐下"了，中间淹不满，**正向压降变大**（第 1 步的折中）。\n- 截止时：折叠椅偶尔也会"放出"一对电子和空穴（反过来的过程），**漏电流变大**。用什么材料做折叠椅，影响很大，见下表。',
      en: '**Chairs have side effects**:\n- When conducting, carriers "sit down" before reaching the middle of N⁻, so it is not flooded and **the forward drop rises** (step 1).\n- When blocking, chairs occasionally "release" a pair (the reverse process), so **leakage rises**. The material used for the chairs matters a lot (table below).',
    },
    methods: { zh: '四种放"折叠椅"的方法', en: 'Four ways to add "folding chairs"' },
    methodsIntro: {
      zh: '放折叠椅的办法有两类：往硅里**掺**少量重金属原子（金、铂），或者用高能粒子**轰击**芯片、打出晶格缺陷（电子辐照、质子 / 氦离子注入）。前三种折叠椅均匀地分布在整个 N⁻ 区；离子注入只在某一深度放一薄层，可以放在阳极附近，第 3 步的软恢复会用到。',
      en: 'There are two ways: **dope** silicon with a little heavy metal (gold, platinum), or **bombard** the chip with energetic particles to create lattice defects (electrons, protons, helium ions). The first three spread chairs evenly through N⁻; ion implantation puts a thin layer at one depth, e.g. near the anode, used for soft recovery in step 3.',
    },
    head: [
      { zh: '方法', en: 'Method' },
      { zh: '折叠椅放在哪', en: 'Where the chairs go' },
      { zh: '漏电流', en: 'Leakage' },
      { zh: '其他', en: 'Notes' },
    ],
  },
  soft: {
    title: { zh: '同样的存储电荷，两种分布（30 A 导通时）', en: 'Same stored charge, two profiles (at 30 A)' },
    a: { zh: 'A：示例 PiN（强阳极，τ = 0.2 µs）', en: 'A: example PiN (strong anode, τ = 0.2 µs)' },
    b: { zh: 'B：弱阳极（注入效率 0.35）+ τ = 0.5 µs', en: 'B: weak anode (injection 0.35) + τ = 0.5 µs' },
    head: [
      { zh: '', en: '' },
      { zh: 'A', en: 'A' },
      { zh: 'B', en: 'B' },
    ],
    anode: { zh: '阳极一侧浓度', en: 'Density at anode' },
    cathode: { zh: '阴极一侧浓度', en: 'Density at cathode' },
    shape: { zh: '分布', en: 'Profile' },
    shapeA: { zh: '阳极侧多、阴极侧少', en: 'High at anode, low at cathode' },
    shapeB: { zh: '阳极侧少、阴极侧多', en: 'Low at anode, high at cathode' },
    modelS: { zh: '本模型算出的软度', en: 'Softness from this model' },
    why: {
      zh: '**为什么要"阳极侧少、阴极侧多"**：关断时阳极一侧先被抽空，空间电荷区从阳极向阴极推进（1.4）。阴极一侧的载流子是最后的"储备"：A 那里本来就少，空间电荷区还没扫到就没了，电流一下子断掉（硬）；B 那里多，空间电荷区停下时还剩一块，电流靠它慢慢拖尾（软）。B 还有个好处：同样的存储电荷，$U_F$ 反而更低（1.52 V 对 1.77 V），因为寿命长了，N⁻ 区中间"淹"得更满。',
      en: '**Why low at the anode, high at the cathode**: at turn-off the anode side empties first and the space-charge region moves from anode to cathode (1.4). Carriers near the cathode are the last reserve: A has few there, they vanish before the region arrives and the current snaps off; B has more, a pocket remains when the region stops and the current tails off. B also has a lower $U_F$ for the same charge (1.52 V vs 1.77 V), because the longer lifetime floods the middle of N⁻ better.',
    },
    ways: {
      zh: '**三种做法**（常组合使用）：\n- **弱阳极**：把 P 阳极做得浓度低、很薄，少注入空穴（本页的 B）。Infineon 的 EMCON（发射极控制）二极管是这个思路。\n- **阳极附近的局部寿命控制**：用氦离子注入，在阳极附近打出一薄层复合中心，让那里的载流子少。Semikron 的 CAL（可控轴向寿命）二极管是这个思路。\n- **场截止层**：用于 N⁻ 区较薄的穿通型器件（1.2 剖面图里的那一层）。没有它，空间电荷区在工作电压下会一直扫到 N⁺，把阴极侧的载流子全部清空；有了它，空间电荷区在它前面停下，阴极侧能留住一块。',
      en: '**Three ways** (often combined):\n- **Weak anode**: a thin, lightly doped P anode injects fewer holes (B on this page). Infineon’s EMCON (emitter-controlled) diodes follow this idea.\n- **Local lifetime control near the anode**: helium implantation makes a thin layer of centres near the anode. Semikron’s CAL (controlled axial lifetime) diodes follow this idea.\n- **Field stop**: for thinner punch-through N⁻ (the layer in the 1.2 cross-section). Without it the space-charge region reaches N⁺ at the working voltage and clears the cathode side; with it the region stops in front of it and a pocket remains.',
    },
    limit: {
      zh: '**模型的局限**：B 的分布确实倒过来了，但把它放进 1.4 的瞬态模型，算出的软度仍只有约 0.13（A 为 0.11），远小于真实快恢复二极管的 1–3。本模型没有场截止层、把载流子推进当作理想的一维过程，算不准恢复末段；所以 1.4 里软恢复的波形用的是标明"示意"的编排曲线。',
      en: '**Model limit**: B’s profile is indeed reversed, but in the 1.4 transient model its softness is still only about 0.13 (A: 0.11), far below the 1–3 of real fast diodes. The model has no field stop and treats the sweep-out as ideal 1-D, so it cannot resolve the end of recovery; that is why 1.4’s soft waveform is a labelled illustration.',
    },
  },
  cls: {
    title: { zh: '按恢复速度分类（1200 V 级）', en: 'Classes by recovery speed (1200 V class)' },
    head: [
      { zh: '类型', en: 'Type' },
      { zh: 't_rr（小信号测试）', en: 't_rr (small-signal)' },
      { zh: 'U_F（额定电流，25 °C）', en: 'U_F (rated current, 25 °C)' },
      { zh: '用途', en: 'Use' },
      { zh: '例子', en: 'Example' },
    ],
    note: {
      zh: '**看手册要看条件**：各厂家对"快""超快"的命名没有统一标准；分类用的 $t_{rr}$ 多是 1 A 左右的小信号测试值，换成额定电流、高 $\\mathrm{d}i/\\mathrm{d}t$、高温的实际工况会长得多（1.4：STTH3012 在 30 A、500 A/µs、125 °C 时约 235 ns）。选型时，先按开关频率定档次，再拿接近实际工况的 $Q_{rr}$、$I_{RM}$、软度去比，同时看 $U_F$ 带来的导通损耗：频率越高，恢复损耗占比越大，越值得用更快的管子。',
      en: '**Read the conditions**: there is no common standard for "fast" and "ultrafast"; the $t_{rr}$ used for classes is mostly a ~1 A small-signal value, far shorter than at rated current, high $\\mathrm{d}i/\\mathrm{d}t$ and high temperature (1.4: STTH3012 ≈ 235 ns at 30 A, 500 A/µs, 125 °C). To choose, set the class by switching frequency, then compare $Q_{rr}$, $I_{RM}$ and softness near the real operating point together with the conduction loss from $U_F$: the higher the frequency, the larger the share of recovery loss and the more a faster diode pays off.',
    },
  },
} as const

/** 四种寿命控制方法（Lutz 等的文献与厂家资料，定性比较） */
export const METHODS: { name: BiText; dist: BiText; leak: BiText; other: BiText }[] = [
  {
    name: { zh: '掺金（扩散）', en: 'Gold (diffusion)' },
    dist: { zh: '均匀', en: 'Uniform' },
    leak: { zh: '**大**：金的能级几乎在禁带正中，也是很强的"产生中心"', en: '**High**: gold’s level is almost exactly mid-gap, a strong generation centre' },
    other: { zh: '现在很少用', en: 'Rarely used today' },
  },
  {
    name: { zh: '掺铂（扩散）', en: 'Platinum (diffusion)' },
    dist: { zh: '均匀', en: 'Uniform' },
    leak: { zh: '小', en: 'Low' },
    other: { zh: '$U_F$ 常为负温度系数，并联时要注意', en: '$U_F$ often has a negative temperature coefficient; take care when paralleling' },
  },
  {
    name: { zh: '电子辐照', en: 'Electron irradiation' },
    dist: { zh: '均匀', en: 'Uniform' },
    leak: { zh: '介于金与铂之间', en: 'Between gold and platinum' },
    other: { zh: '$U_F$ 一般为正温度系数，便于并联；放在工艺后段（高温会退火）', en: '$U_F$ usually has a positive temperature coefficient, easy to parallel; done late in the process (anneals at high temperature)' },
  },
  {
    name: { zh: '质子 / 氦离子注入', en: 'Proton / helium implantation' },
    dist: { zh: '**局部**：某一深度的一薄层', en: '**Local**: a thin layer at one depth' },
    leak: { zh: '取决于这一层在哪里：落在反偏的空间电荷区里会明显增大', en: 'Depends on where the layer sits: higher if inside the reverse space-charge region' },
    other: { zh: '可放在阳极附近，用来做软恢复', en: 'Can sit near the anode for soft recovery' },
  },
]

/** 分类表：没有统一标准，以下是厂家命名的大致档次 */
export const CLASSES: { type: BiText; trr: BiText; uf: BiText; use: BiText; ex: BiText }[] = [
  {
    type: { zh: '普通（整流）二极管', en: 'Standard (rectifier)' },
    trr: { zh: '微秒级，手册通常不给', en: 'Microseconds, usually not given' },
    uf: { zh: '约 1–1.3 V', en: 'About 1–1.3 V' },
    use: { zh: '工频整流', en: 'Mains rectification' },
    ex: { zh: 'ST STBR3012：30 A 时典型 1.05 V、最大 1.3 V；不给 $t_{rr}$', en: 'ST STBR3012: 1.05 V typ, 1.3 V max at 30 A; no $t_{rr}$' },
  },
  {
    type: { zh: '快恢复二极管', en: 'Fast recovery' },
    trr: { zh: '数百纳秒（如 Vishay 1N4933 最大 200 ns）', en: 'Hundreds of ns (e.g. Vishay 1N4933 max 200 ns)' },
    uf: { zh: '约 1.5–2.5 V', en: 'About 1.5–2.5 V' },
    use: { zh: '斩波、逆变的续流', en: 'Freewheeling in choppers and inverters' },
    ex: { zh: 'IXYS DSEI30-12A：30 A、200 A/µs、540 V 时 $t_{rr}$ 典型 160 ns（25 °C）', en: 'IXYS DSEI30-12A: $t_{rr}$ 160 ns typ at 30 A, 200 A/µs, 540 V (25 °C)' },
  },
  {
    type: { zh: '超快恢复二极管', en: 'Ultrafast recovery' },
    trr: { zh: '约 100 ns 以下', en: 'Below about 100 ns' },
    uf: { zh: '约 1.5–2.5 V', en: 'About 1.5–2.5 V' },
    use: { zh: '高频续流、PFC', en: 'High-frequency freewheeling, PFC' },
    ex: { zh: 'ST STTH3012：1 A 小信号 48 ns；30 A 时 $U_F$ 最大 2.25 V', en: 'ST STTH3012: 48 ns small-signal at 1 A; $U_F$ max 2.25 V at 30 A' },
  },
]

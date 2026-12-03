// 2.1-1（需要可控开关）、2.2（符号、剖面、封装）的界面文字
export const UI_NEED = {
  title: { zh: '用小功率的信号，控制大功率的通断', en: 'A small signal switching a large load' },
  load: { zh: '负载', en: 'Load' },
  on: { zh: '通', en: 'on' },
  off: { zh: '断', en: 'off' },
  ctl: { zh: '控制信号', en: 'Control' },
  ratio: {
    zh: '以 2.4 的测试电路为例：125 V、5 A，负载功率约 600 W；功率 BJT 的基极只要约 1 A、1 V，控制功率约 1 W。真实电路里这个开关每秒要通断上万次。',
    en: 'In the 2.4 test circuit the load takes ~600 W (125 V, 5 A) while the BJT base needs only ~1 W; real converters switch tens of thousands of times a second.',
  },
  wants: { zh: '对这个开关的要求', en: 'What the switch must do' },
  list: [
    { zh: '能用控制信号让它导通，也能让它关断', en: 'Turn on and turn off on command' },
    { zh: '导通时压降小（发热少）', en: 'Low on-state voltage' },
    { zh: '关断时能扛住高电压、漏电流小', en: 'Block high voltage with little leakage' },
    { zh: '通断得快（每秒上万次）', en: 'Switch fast' },
    { zh: '控制它所需的功率小', en: 'Need little control power' },
  ],
  classTitle: { zh: '电力电子器件按控制能力分三类', en: 'Three classes by controllability' },
  classes: [
    { key: 'none', name: { zh: '不可控', en: 'Uncontrolled' }, what: { zh: '通断全由外电路决定', en: 'The circuit decides' }, who: { zh: '功率二极管（第 1 章）', en: 'Power diodes (ch. 1)' } },
    { key: 'half', name: { zh: '半控', en: 'Semi-controlled' }, what: { zh: '能控制导通，不能控制关断', en: 'Can turn on, cannot turn off' }, who: { zh: '晶闸管（第 3 章）', en: 'Thyristors (ch. 3)' } },
    { key: 'full', name: { zh: '全控', en: 'Fully controlled' }, what: { zh: '导通、关断都能控制', en: 'Can turn on and off' }, who: { zh: '功率 BJT（本章）、GTO、MOSFET、IGBT、IGCT', en: 'Power BJT (this chapter), GTO, MOSFET, IGBT, IGCT' } },
  ],
  note: { zh: '示意电路：开关画成方框，通断每 1.6 s 切换一次只为看得清；功率数值取 2.4 测试电路的量级。', en: 'Schematic only; the 1.6 s toggling is slowed down for viewing.' },
}

export type Term = 'B' | 'C' | 'E'

/** 2.2-1 符号与三个区 */
export const UI_SYM = {
  clickHint: { zh: '点 B、C、E', en: 'Click B, C or E' },
  stripLabel: { zh: '功率 BJT 的四层结构与三个电极', en: 'Four layers and three terminals' },
  layers: {
    e: { zh: 'N⁺', en: 'N⁺' },
    b: { zh: 'P', en: 'P' },
    nm: { zh: 'N⁻', en: 'N⁻' },
    np: { zh: 'N⁺', en: 'N⁺' },
  },
  hidden: { zh: '符号里画不出的 N⁻：截止时由它承受电压', en: 'The N⁻ layer the symbol hides: it blocks the voltage' },
  eFlow: { zh: '导通时电子的流向（电流方向相反）', en: 'Electron flow when on (current is opposite)' },
  terms: {
    E: { name: { zh: '发射极 E', en: 'Emitter E' }, text: { zh: '接重掺杂的 N⁺ 发射区，向基区注入电子。NPN 的电流从发射极流出，所以符号上的箭头朝外；I_E = I_C + I_B。', en: 'The heavily doped N⁺ emitter injects electrons into the base; current leaves here, so the arrow points out.' } },
    B: { name: { zh: '基极 B', en: 'Base B' }, text: { zh: '接很薄的 P 基区。基极电流补充基区里被复合、被反注入消耗的空穴，由它控制整只器件（2.1）。', en: 'The thin P base; the base current replaces the holes used up and controls the device.' } },
    C: { name: { zh: '集电极 C', en: 'Collector C' }, text: { zh: '接芯片背面的 N⁺ 衬底；衬底与基区之间是又淡又厚的 N⁻ 漂移区——符号上看不出来，截止时的电压几乎全由它承受，导通时它的电阻又是麻烦（2.3 的准饱和）。', en: 'The N⁺ substrate at the back; between it and the base lies the thick N⁻ drift layer that blocks the voltage.' } },
  },
  npn: { zh: '箭头朝外：电子导电，功率电路几乎都用它', en: 'Arrow out; electrons conduct — the usual power type' },
  pnp: { zh: '箭头朝里：空穴导电，迁移率低，同样尺寸更慢、压降更高', en: 'Arrow in; holes conduct — slower, higher drop' },
  name: { zh: '国内教材常把功率 BJT 叫"电力晶体管"（GTR，Giant Transistor，巨型晶体管）。本书按 IEC 与业界习惯叫双极型晶体管（BJT）。', en: 'Chinese textbooks often call it GTR (Giant Transistor); we use the IEC term bipolar junction transistor (BJT).' },
}

export type CrowdMode = 'low' | 'on' | 'off'

/** 2.2-2 剖面与叉指 */
export const UI_SEC = {
  viewLabel: { zh: '视图', en: 'View' },
  views: {
    section: { zh: '纵向剖面', en: 'Cross-section' },
    top: { zh: '俯视（叉指）', en: 'Top view (fingers)' },
  },
  full: { zh: '整片（真实比例）', en: 'Whole die (to scale)' },
  zoom: { zh: '放大正面 90 µm（横、竖同一比例）', en: 'Top 90 µm enlarged (same scale both ways)' },
  crowdLabel: { zh: '电流状态', en: 'Current state' },
  crowd: {
    low: { zh: '小电流', en: 'Low current' },
    on: { zh: '大电流开通', en: 'High-current turn-on' },
    off: { zh: '关断（抽基极电流）', en: 'Turn-off (base current pulled)' },
  },
  crowdCap: {
    low: { zh: '小电流：基区横向压降很小，发射极条下面均匀注入', en: 'Low current: uniform injection' },
    on: { zh: '开通：电流挤在发射极条靠基极的两边（示意）', en: 'Turn-on: current crowds at the finger edges' },
    off: { zh: '关断：边缘先截止，电流被挤到发射极条中间（示意）', en: 'Turn-off: current is squeezed to the finger centre' },
  },
  topE: { zh: '发射极焊盘', en: 'Emitter pad' },
  topB: { zh: '基极焊盘', en: 'Base pad' },
  topC: { zh: '背面：集电极', en: 'Back: collector' },
  textSection: {
    zh: '整片 278 µm 里，发射区和基区只有最上面的 18 µm；N⁻ 60 µm 负责耐压，最厚的 N⁺ 衬底主要为了机械强度。放大图里，基极电流（空穴，红色箭头）要横着流过发射极条下面很薄的基区才能送到，路上有压降：大电流开通时边缘的发射结正偏更多，电子注入（蓝色，粗细表示电流密度）挤在边缘；关断时反过来，挤在中间。条越窄，集边越轻。',
    en: 'In a 278 µm die the emitter and base occupy only the top 18 µm. Base current must flow sideways under the emitter fingers, so injection crowds at the finger edges during turn-on and at the centre during turn-off.',
  },
  textTop: {
    zh: '俯视：发射极做成许多细长的"手指"，基极的手指插在它们之间（叉指结构），每条发射极都离基极很近。两个焊盘各接一根键合线；集电极是整个芯片背面，焊在管壳的金属底板上。',
    en: 'Top view: interleaved emitter and base fingers keep every part of the emitter close to a base contact; the collector is the whole back side.',
  },
  scaled: {
    zh: 'N⁻ 60 µm 为示例器件的值；发射区结深 8 µm、基区结深 18 µm、衬底 200 µm 为同类高压管的常见量级。电流集边的箭头只表示方向与相对大小（示意），叉指的条数、宽度也是示意。',
    en: 'N⁻ 60 µm is the example value; other thicknesses are typical orders of magnitude. Crowding arrows and finger counts are illustrative.',
  },
}

export type BjtPkg = 'to220' | 'to3' | 'to247' | 'module'

/** 2.2-3 封装 */
export const UI_PKG = {
  items: {
    to220: {
      name: { zh: 'TO-220', en: 'TO-220' },
      text: { zh: '最常见的塑封功率管，几安到十几安。MJE13007（8 A）就是这种封装：引脚 1 基极、2 集电极、3 发射极。', en: 'The common plastic power package; the MJE13007 (8 A) uses it: pin 1 base, 2 collector, 3 emitter.' },
      c: { zh: '金属散热片与中间的引脚都是集电极。', en: 'The metal tab and the middle pin are the collector.' },
    },
    to3: {
      name: { zh: 'TO-3 金属壳', en: 'TO-3 metal can' },
      text: { zh: '经典的金属封装（如 2N3055），只有基极、发射极两根引脚从底部伸出，用两个螺钉固定在散热器上，散热好、气密。', en: 'The classic metal can (e.g. 2N3055): only base and emitter pins; the case bolts to the heatsink.' },
      c: { zh: '整个金属外壳就是集电极。', en: 'The whole metal case is the collector.' },
    },
    to247: {
      name: { zh: 'TO-3P / TO-247', en: 'TO-3P / TO-247' },
      text: { zh: '比 TO-220 大，芯片更大、热阻更小，十几到几十安。第 1 章 1.2 的 3D 模型就是 TO-247。', en: 'Larger than TO-220 for bigger dies and lower thermal resistance (see the 3D model in 1.2).' },
      c: { zh: '金属背板与中间的引脚是集电极。', en: 'The metal back and the middle pin are the collector.' },
    },
    module: {
      name: { zh: '模块（GTR 模块）', en: 'Modules (GTR modules)' },
      text: { zh: '把一到六个开关（多为达林顿，见 2.6）、续流二极管装在一块绝缘底板上，螺钉端子接线，几十到几百安。1980 年代变频器、UPS 的主力，后来被 IGBT 模块取代。', en: 'One to six switches (usually Darlingtons, 2.6) plus diodes on an insulated base plate; tens to hundreds of amps.' },
      c: { zh: '底板与芯片之间有陶瓷绝缘，底板不带电。', en: 'A ceramic layer insulates the base plate from the chips.' },
    },
  } as Record<BjtPkg, { name: { zh: string; en: string }; text: { zh: string; en: string }; c: { zh: string; en: string } }>,
  warn: { zh: '分立管的金属底板就是集电极：装散热器时要垫绝缘片，或让散热器带电并做好防护。', en: 'On discrete parts the metal tab is the collector: insulate it from the heatsink or treat the heatsink as live.' },
  scaled: { zh: '简图只表现外形特征，不按比例；电流范围是量级。', en: 'Sketches are not to scale; current ranges are orders of magnitude.' },
}

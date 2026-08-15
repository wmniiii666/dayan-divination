import type { Trigram, TrigramName, Hexagram, Line, Element } from './types';
import { HEXAGRAMS_PART1 } from './hexagrams_part1';
import { HEXAGRAMS_PART2 } from './hexagrams_part2';
import { HEXAGRAMS_PART3 } from './hexagrams_part3';
import { HEXAGRAMS_PART4 } from './hexagrams_part4';

// ============ 八卦 ============

export const TRIGRAMS: Record<TrigramName, Trigram> = {
  '乾': { name: '乾', symbol: '☰', element: '金', nature: '天', binary: [1, 1, 1] },
  '兑': { name: '兑', symbol: '☱', element: '金', nature: '泽', binary: [1, 1, 0] },
  '离': { name: '离', symbol: '☲', element: '火', nature: '火', binary: [1, 0, 1] },
  '震': { name: '震', symbol: '☳', element: '木', nature: '雷', binary: [1, 0, 0] },
  '巽': { name: '巽', symbol: '☴', element: '木', nature: '风', binary: [0, 1, 1] },
  '坎': { name: '坎', symbol: '☵', element: '水', nature: '水', binary: [0, 1, 0] },
  '艮': { name: '艮', symbol: '☶', element: '土', nature: '山', binary: [0, 0, 1] },
  '坤': { name: '坤', symbol: '☷', element: '土', nature: '地', binary: [0, 0, 0] },
};

// 由二进制（从下到上三位）获取八卦名
const BINARY_TO_TRIGRAM: Record<string, TrigramName> = {
  '111': '乾', '110': '兑', '101': '离', '100': '震',
  '011': '巽', '010': '坎', '001': '艮', '000': '坤',
};

export function getTrigramByBinary(lower: number, middle: number, upper: number): TrigramName {
  return BINARY_TO_TRIGRAM[`${lower}${middle}${upper}`];
}

// ============ 说卦传——八卦取象 ============

export const TRIGRAM_IMAGERY: Record<TrigramName, {
  nature: string;
  family: string;
  body: string;
  animal: string;
  direction: string;
  attributes: string[];
}> = {
  '乾': {
    nature: '天', family: '父', body: '首', animal: '马', direction: '西北',
    attributes: ['健', '刚', '圆', '君', '父', '玉', '金', '寒', '冰', '大赤', '良马', '老马', '瘠马', '驳马', '木果'],
  },
  '坤': {
    nature: '地', family: '母', body: '腹', animal: '牛', direction: '西南',
    attributes: ['顺', '柔', '方', '母', '布', '釜', '吝啬', '均', '子母牛', '大舆', '文', '众', '柄', '黑'],
  },
  '震': {
    nature: '雷', family: '长男', body: '足', animal: '龙', direction: '东',
    attributes: ['动', '决躁', '苍筤竹', '萑苇', '善鸣马', '馵足马', '作足马', '的颡马', '反生稼', '健', '蕃鲜'],
  },
  '巽': {
    nature: '风', family: '长女', body: '股', animal: '鸡', direction: '东南',
    attributes: ['入', '木', '绳直', '工', '白', '长', '高', '进退', '不果', '臭', '寡发人', '广颡人', '多白眼人', '近利市三倍'],
  },
  '坎': {
    nature: '水', family: '中男', body: '耳', animal: '豕', direction: '北',
    attributes: ['陷', '沟渎', '隐伏', '矫輮', '弓轮', '加忧人', '心病人', '耳痛人', '血卦', '赤', '美脊马', '亟心马', '下首马', '薄蹄马', '曳马', '多眚舆', '通', '月', '盗', '坚木多心'],
  },
  '离': {
    nature: '火', family: '中女', body: '目', animal: '雉', direction: '南',
    attributes: ['丽', '明', '日', '电', '中女', '甲胄', '戈兵', '大腹人', '干卦', '鳖', '蟹', '蠃', '蚌', '龟', '科上槁木'],
  },
  '艮': {
    nature: '山', family: '少男', body: '手', animal: '狗', direction: '东北',
    attributes: ['止', '径路', '小石', '门阙', '果蓏', '阍寺', '指', '狗', '鼠', '黔喙之属', '坚木多节'],
  },
  '兑': {
    nature: '泽', family: '少女', body: '口', animal: '羊', direction: '西',
    attributes: ['说', '口舌', '毁折', '附决', '妾', '羊', '刚卤地'],
  },
};

// ============ 纳甲装卦数据 ============

// 纳甲天干地支分配
// 每卦六爻从下往上纳干支
// 阳卦顺行（子寅辰...），阴卦逆行（未巳卯...）
const NAJIA_ASSIGNMENT: Record<TrigramName, {
  stem: string; // 天干
  branches: string[]; // 六爻地支（从初到上）——八纯卦用
  branchElements: Element[]; // 对应五行
}> = {
  '乾': {
    stem: '甲壬',
    branches: ['子', '寅', '辰', '午', '申', '戌'],
    branchElements: ['水', '木', '土', '火', '金', '土'],
  },
  '坤': {
    stem: '乙癸',
    branches: ['未', '巳', '卯', '丑', '亥', '酉'],
    branchElements: ['土', '火', '木', '土', '水', '金'],
  },
  '震': {
    stem: '庚',
    branches: ['子', '寅', '辰', '午', '申', '戌'],
    branchElements: ['水', '木', '土', '火', '金', '土'],
  },
  '巽': {
    stem: '辛',
    branches: ['丑', '亥', '酉', '未', '巳', '卯'],
    branchElements: ['土', '水', '金', '土', '火', '木'],
  },
  '坎': {
    stem: '戊',
    branches: ['寅', '辰', '午', '申', '戌', '子'],
    branchElements: ['木', '土', '火', '金', '土', '水'],
  },
  '离': {
    stem: '己',
    branches: ['卯', '丑', '亥', '酉', '未', '巳'],
    branchElements: ['木', '土', '水', '金', '土', '火'],
  },
  '艮': {
    stem: '丙',
    branches: ['辰', '午', '申', '戌', '子', '寅'],
    branchElements: ['土', '火', '金', '土', '水', '木'],
  },
  '兑': {
    stem: '丁',
    branches: ['巳', '卯', '丑', '亥', '酉', '未'],
    branchElements: ['火', '木', '土', '水', '金', '土'],
  },
};

// 八宫卦序（八纯卦 + 一世到五世 + 游魂 + 归魂）
// 每卦：[上下卦二进制, 卦名]
export const EIGHT_PALACES: Record<string, {
  element: Element;
  hexagrams: { name: string; worldLine: number; responseLine: number; type: 'pure'|'1st'|'2nd'|'3rd'|'4th'|'5th'|'wandering'|'returning' }[];
}> = {
  '乾宫': {
    element: '金',
    hexagrams: [
      { name: '乾为天', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '天风姤', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '天山遁', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '天地否', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '风地观', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '山地剥', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '火地晋', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '火天大有', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '坎宫': {
    element: '水',
    hexagrams: [
      { name: '坎为水', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '水泽节', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '水雷屯', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '水火既济', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '泽火革', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '雷火丰', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '地火明夷', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '地水师', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '艮宫': {
    element: '土',
    hexagrams: [
      { name: '艮为山', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '山火贲', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '山天大畜', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '山泽损', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '火泽睽', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '天泽履', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '风泽中孚', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '风山渐', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '震宫': {
    element: '木',
    hexagrams: [
      { name: '震为雷', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '雷地豫', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '雷水解', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '雷风恒', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '地风升', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '水风井', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '泽风大过', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '泽雷随', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '巽宫': {
    element: '木',
    hexagrams: [
      { name: '巽为风', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '风天小畜', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '风火家人', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '风雷益', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '天雷无妄', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '火雷噬嗑', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '山雷颐', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '山风蛊', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '离宫': {
    element: '火',
    hexagrams: [
      { name: '离为火', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '火山旅', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '火风鼎', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '火水未济', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '山水蒙', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '风水涣', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '天水讼', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '天火同人', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '坤宫': {
    element: '土',
    hexagrams: [
      { name: '坤为地', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '地雷复', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '地泽临', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '地天泰', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '雷天大壮', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '泽天夬', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '水天需', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '水地比', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
  '兑宫': {
    element: '金',
    hexagrams: [
      { name: '兑为泽', worldLine: 5, responseLine: 2, type: 'pure' },
      { name: '泽水困', worldLine: 0, responseLine: 3, type: '1st' },
      { name: '泽地萃', worldLine: 1, responseLine: 4, type: '2nd' },
      { name: '泽山咸', worldLine: 2, responseLine: 5, type: '3rd' },
      { name: '水山蹇', worldLine: 3, responseLine: 0, type: '4th' },
      { name: '地山谦', worldLine: 4, responseLine: 1, type: '5th' },
      { name: '雷山小过', worldLine: 3, responseLine: 0, type: 'wandering' },
      { name: '雷泽归妹', worldLine: 2, responseLine: 5, type: 'returning' },
    ],
  },
};

// 五行生克：宫五行 → 爻五行 → 六亲
function getSixRelation(palaceElement: Element, branchElement: Element): string {
  if (palaceElement === branchElement) return '兄弟';
  // 我生者为子孙
  const generates: Record<Element, Element> = {
    '金': '水', '水': '木', '木': '火', '火': '土', '土': '金',
  };
  // 生我者为父母
  const generatedBy: Record<Element, Element> = {
    '金': '土', '土': '火', '火': '木', '木': '水', '水': '金',
  };
  // 我克者为妻财
  const overcomes: Record<Element, Element> = {
    '金': '木', '木': '土', '土': '水', '水': '火', '火': '金',
  };
  // 克我者为官鬼
  const overcomeBy: Record<Element, Element> = {
    '金': '火', '火': '水', '水': '土', '土': '木', '木': '金',
  };

  if (generates[palaceElement] === branchElement) return '子孙';
  if (generatedBy[palaceElement] === branchElement) return '父母';
  if (overcomes[palaceElement] === branchElement) return '妻财';
  if (overcomeBy[palaceElement] === branchElement) return '官鬼';
  return '兄弟';
}

/**
 * 为一卦装纳甲（干支、六亲、世应）
 */
export function assignNajia(hexagram: Hexagram, lines: Line[]): Line[] {
  // 查找该卦属于哪一宫
  let palace = '';
  let palaceElement: Element = '金';
  let worldLine = 5;
  let responseLine = 2;

  for (const [palaceName, palaceData] of Object.entries(EIGHT_PALACES)) {
    const found = palaceData.hexagrams.find(h => {
      const shortName = h.name.replace(/为[天地雷风水火山泽]/, '');
      return h.name === hexagram.chineseName
        || shortName === hexagram.chineseName
        || hexagram.chineseName === shortName.slice(-1)
        || hexagram.chineseName === h.name.slice(-1)
        || h.name.endsWith(hexagram.chineseName);
    });
    if (found) {
      palace = palaceName;
      palaceElement = palaceData.element;
      worldLine = found.worldLine;
      responseLine = found.responseLine;
      break;
    }
  }

  hexagram.palace = palace;
  hexagram.palaceElement = palaceElement;
  hexagram.worldLine = worldLine;
  hexagram.responseLine = responseLine;

  // 装干支：内卦(下卦)纳内卦干支，外卦(上卦)纳外卦干支
  const lowerNajia = NAJIA_ASSIGNMENT[hexagram.lowerTrigram];
  const upperNajia = NAJIA_ASSIGNMENT[hexagram.upperTrigram];

  const result = lines.map((line, idx) => {
    let stem: string;
    let branch: string;
    let branchEl: Element;

    if (idx < 3) {
      // 内卦（下卦）：初爻、二爻、三爻
      branch = lowerNajia.branches[idx];
      branchEl = lowerNajia.branchElements[idx];
      stem = lowerNajia.stem[0]; // 内卦用阳干/首字
    } else {
      // 外卦（上卦）：四爻、五爻、上爻
      const outerIdx = idx - 3;
      branch = upperNajia.branches[outerIdx + 3];
      branchEl = upperNajia.branchElements[outerIdx + 3];
      stem = upperNajia.stem.length > 1 ? upperNajia.stem[1] : upperNajia.stem[0];
    }

    return {
      ...line,
      heavenlyStem: stem,
      earthlyBranch: branch,
      branchElement: branchEl,
      sixRelation: getSixRelation(palaceElement, branchEl),
    };
  });

  return result;
}

// ============ 64卦数据整合 ============

// 繁体→简体映射
const T2S_TRIGRAM: Record<string, TrigramName> = {
  '乾': '乾', '兑': '兑', '離': '离', '离': '离', '震': '震',
  '巽': '巽', '坎': '坎', '艮': '艮', '坤': '坤', '兌': '兑',
};

const T2S_NAME: Record<string, string> = {
  '乾': '乾', '坤': '坤', '屯': '屯', '蒙': '蒙', '需': '需',
  '訟': '讼', '讼': '讼', '師': '师', '师': '师', '比': '比',
  '小畜': '小畜', '履': '履', '泰': '泰', '否': '否',
  '同人': '同人', '大有': '大有', '謙': '谦', '谦': '谦', '豫': '豫',
  '隨': '随', '随': '随', '蠱': '蛊', '蛊': '蛊', '臨': '临', '临': '临',
  '觀': '观', '观': '观', '噬嗑': '噬嗑', '賁': '贲', '贲': '贲',
  '剝': '剥', '剥': '剥', '復': '复', '复': '复',
  '无妄': '无妄', '無妄': '无妄', '大畜': '大畜',
  '頤': '颐', '颐': '颐', '大過': '大过', '大过': '大过', '坎': '坎',
  '離': '离', '离': '离', '咸': '咸', '恆': '恒', '恒': '恒',
  '遯': '遁', '遁': '遁', '大壯': '大壮', '大壮': '大壮',
  '晉': '晋', '晋': '晋', '明夷': '明夷', '家人': '家人',
  '睽': '睽', '蹇': '蹇', '解': '解', '損': '损', '损': '损', '益': '益',
  '夬': '夬', '姤': '姤', '萃': '萃', '升': '升', '困': '困', '井': '井',
  '革': '革', '鼎': '鼎', '震': '震', '艮': '艮',
  '漸': '渐', '渐': '渐', '歸妹': '归妹', '归妹': '归妹',
  '豐': '丰', '丰': '丰', '旅': '旅', '巽': '巽',
  '兌': '兑', '兑': '兑', '渙': '涣', '涣': '涣', '節': '节', '节': '节',
  '中孚': '中孚', '小過': '小过', '小过': '小过',
  '既濟': '既济', '既济': '既济', '未濟': '未济', '未济': '未济',
};

function normalizeHexagram(raw: any): Hexagram {
  const upper = T2S_TRIGRAM[raw.upperTrigram] || raw.upperTrigram;
  const lower = T2S_TRIGRAM[raw.lowerTrigram] || raw.lowerTrigram;
  const name = T2S_NAME[raw.chineseName] || raw.chineseName;
  return {
    number: raw.number,
    name: raw.name,
    chineseName: name,
    upperTrigram: upper,
    lowerTrigram: lower,
    judgment: raw.judgment,
    tuan: raw.tuan,
    xiang: raw.xiang,
    wenyan: raw.wenyan,
    lines: raw.lines,
    palace: undefined,
    palaceElement: undefined,
    worldLine: undefined,
    responseLine: undefined,
  } as Hexagram;
}

const ALL_RAW = [
  ...HEXAGRAMS_PART1,
  ...HEXAGRAMS_PART2,
  ...HEXAGRAMS_PART3,
  ...HEXAGRAMS_PART4,
];

export const HEXAGRAMS: Hexagram[] = ALL_RAW.map(normalizeHexagram);

// 建立索引
const HEXAGRAM_BY_NUMBER: Map<number, Hexagram> = new Map();
const HEXAGRAM_BY_NAME: Map<string, Hexagram> = new Map();
const HEXAGRAM_BY_BINARY: Map<string, Hexagram> = new Map();

for (const hex of HEXAGRAMS) {
  HEXAGRAM_BY_NUMBER.set(hex.number, hex);
  HEXAGRAM_BY_NAME.set(hex.chineseName, hex);
  const lower = TRIGRAMS[hex.lowerTrigram];
  const upper = TRIGRAMS[hex.upperTrigram];
  // 二进制：从下到上(初→上)，即 lower.binary + upper.binary
  const binKey = [
    lower.binary[0], lower.binary[1], lower.binary[2],
    upper.binary[0], upper.binary[1], upper.binary[2],
  ].join('');
  HEXAGRAM_BY_BINARY.set(binKey, hex);
}

export function getHexagramByNumber(num: number): Hexagram {
  const hex = HEXAGRAM_BY_NUMBER.get(num);
  if (!hex) throw new Error(`未知卦序：${num}`);
  return hex;
}

export function getHexagramByName(name: string): Hexagram {
  const normalized = T2S_NAME[name] || name;
  const hex = HEXAGRAM_BY_NAME.get(normalized);
  if (!hex) throw new Error(`未知卦名：${name}（规范化后：${normalized}）`);
  return hex;
}

/**
 * 根据六爻二进制数组（从初爻到上爻，1阳0阴）查找卦
 */
export function getHexagramByLines(lines: [number, number, number, number, number, number]): Hexagram {
  const key = lines.join('');
  const hex = HEXAGRAM_BY_BINARY.get(key);
  if (!hex) throw new Error(`未知卦象二进制：${key}`);
  return hex;
}

/**
 * 获取卦的上下经卦
 */
export function getHexagramTrigrams(hex: Hexagram): { upper: Trigram; lower: Trigram } {
  return {
    upper: TRIGRAMS[hex.upperTrigram],
    lower: TRIGRAMS[hex.lowerTrigram],
  };
}

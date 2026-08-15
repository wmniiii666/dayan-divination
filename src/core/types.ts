// ============ 基础类型 ============

export type TrigramSymbol = '☰' | '☱' | '☲' | '☳' | '☴' | '☵' | '☶' | '☷';
export type TrigramName = '乾' | '兑' | '离' | '震' | '巽' | '坎' | '艮' | '坤';
export type Element = '金' | '木' | '水' | '火' | '土';
export type YinYang = '阴' | '阳';
export type LineType = '老阳' | '少阴' | '少阳' | '老阴'; // 6老阴,7少阳,8少阴,9老阳

export interface Trigram {
  name: TrigramName;
  symbol: TrigramSymbol;
  element: Element;
  nature: string; // 天、泽、火、雷、风、水、山、地
  binary: [number, number, number]; // 从下到上：1=阳,0=阴
}

// ============ 爻相关 ============

export interface Line {
  position: 0 | 1 | 2 | 3 | 4 | 5; // 0=初爻, 5=上爻
  value: 6 | 7 | 8 | 9; // 6老阴,7少阳,8少阴,9老阳
  isChanging: boolean; // 是否动爻（老阴/老阳）
  yinYang: YinYang;
  lineType: LineType;
  // 纳甲
  heavenlyStem?: string; // 天干
  earthlyBranch?: string; // 地支
  branchElement?: Element; // 地支五行
  sixRelation?: string; // 六亲
}

// ============ 卦相关 ============

export interface Hexagram {
  number: number; // 卦序（1-64）
  name: string;
  chineseName: string;
  upperTrigram: TrigramName;
  lowerTrigram: TrigramName;
  judgment: string; // 卦辞
  tuan: string; // 彖传
  xiang: string; // 大象传
  lines: {
    text: string; // 爻辞
    xiang: string; // 小象传
  }[]; // 6条，索引0=初爻
  wenyan?: string; // 文言传（仅乾坤）
  // 纳甲信息
  palace?: string; // 宫位
  palaceElement?: Element; // 宫五行
  worldLine?: number; // 世爻位置(0-5)
  responseLine?: number; // 应爻位置(0-5)
}

// ============ 大衍筮法相关 ============

export type DivinationStep =
  | { phase: 'intro' }
  | { phase: 'question' }
  | {
      phase: 'divining';
      currentLine: number; // 0-5，当前第几爻
      currentChange: number; // 0-2，第几变（0=第一变,1=第二变,2=第三变）
      stage: 'fenEr' | 'guaYi' | 'dieSi_left' | 'dieSi_right' | 'guiQi' | 'result';
      leftCount: number; // 左堆策数
      rightCount: number; // 右堆策数
      hangOne: number; // 挂一之策（0或1）
      leftRemainder: number; // 左揲四余数
      rightRemainder: number; // 右揲四余数
      totalBefore: number; // 本变开始时总策数
      totalAfter: number; // 归奇之后剩余策数
    }
  | { phase: 'complete'; hexagramResult: HexagramResult };

export interface DivinationSession {
  question: string;
  lines: Line[]; // 6爻，从下到上
  currentStep: DivinationStep;
}

export interface HexagramResult {
  originalHexagram: Hexagram;
  changedHexagram: Hexagram | null;
  lines: Line[];
  changingLines: number[]; // 动爻位置(0-5)
  // 按朱熹规则的断卦指引
  judgmentMethod: string; // 用什么规则断
  primaryText: string; // 主要参考文本
}

// ============ 分变结果 ============

export interface ChangeResult {
  changeIndex: number; // 0,1,2
  totalBefore: number; // 变前总策数
  leftCount: number;
  rightCount: number;
  hangOne: number;
  leftRemainder: number;
  rightRemainder: number;
  remainderTotal: number; // 挂扐总数
  totalAfter: number; // 变后总策数
}

// ============ AI解卦相关 ============

export interface DivinationReading {
  originalName: string;
  changedName: string | null;
  judgment: string;
  changingLineTexts: string;
  analysis: string;
  advice: string;
  cautions: string;
  disclaimer: string;
}

// ============ 蓍草视觉 ============

export interface StalkGroup {
  id: string;
  count: number;
  x: number;
  y: number;
}

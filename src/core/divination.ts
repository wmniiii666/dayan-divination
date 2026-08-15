import type { Line, LineType, ChangeResult, HexagramResult } from './types';
import { getHexagramByLines } from './yijing';

// 大衍之数五十，其用四十有九
const INITIAL_TOTAL = 49;

/**
 * 计算右堆揲四余数
 * @param r1 左堆余数(1-4)
 * @param N 当前变总策数（挂一之前）
 * @returns 右堆（挂一之后）的揲四余数
 */
function computeRightRemainder(r1: number, N: number): number {
  // N = A + B, A%4 = r1, B%4 = r2_prime
  // r1 + r2_prime ≡ N (mod 4), r2_prime ∈ {1,2,3,4}
  let r2_prime = ((N - r1 - 1) % 4) + 1;
  if (r2_prime <= 0) r2_prime += 4;
  // B' = B - 1, 右堆挂一后揲四
  const r2 = r2_prime === 1 ? 4 : r2_prime - 1;
  return r2;
}

/**
 * 执行一变
 * @param currentTotal 变前总策数
 * @param leftRemainder 用户选择的左堆余数(1-4)
 * @returns 变的结果
 */
export function performChange(currentTotal: number, leftRemainder: number): ChangeResult {
  const r1 = leftRemainder;
  const r2 = computeRightRemainder(r1, currentTotal);
  const hangOne = 1;
  const remainderTotal = hangOne + r1 + r2;
  const totalAfter = currentTotal - remainderTotal;

  // 根据余数反推左右堆数量（仅用于可视化展示）
  // A ≡ r1 (mod 4), B = N - A, 挂一后 B'=B-1 ≡ r2 (mod 4)
  // 我们需要找到合理的A和B值
  const minLeft = Math.max(1, r1);
  const maxLeft = currentTotal - 2; // 至少留1根给右堆+挂一
  // 找一个满足 A%4==r1 且 B'=N-A-1%4==r2 的A
  let leftCount = r1;
  // 确保A + B = N, B = N-A, B-1 ≡ r2 (mod 4) => N-A-1 ≡ r2 (mod 4) => A ≡ N-1-r2 (mod 4)
  // 因为 r1 + r2' ≡ N (mod 4), r2' = r2==4?1:r2+1, 所以数学上保证一致
  // 选一个视觉上合理的分堆：左堆占总数的40%-60%之间
  const targetLeft = Math.floor(currentTotal * (0.4 + Math.random() * 0.2));
  leftCount = targetLeft - ((targetLeft - r1 + 4) % 4);
  if (leftCount < minLeft) leftCount += 4 * Math.ceil((minLeft - leftCount) / 4);
  if (leftCount > maxLeft) leftCount -= 4 * Math.ceil((leftCount - maxLeft) / 4);
  // 最终校正
  while (leftCount < minLeft) leftCount += 4;
  while (leftCount > maxLeft) leftCount -= 4;
  const rightCount = currentTotal - leftCount;

  return {
    changeIndex: 0,
    totalBefore: currentTotal,
    leftCount,
    rightCount,
    hangOne,
    leftRemainder: r1,
    rightRemainder: r2,
    remainderTotal,
    totalAfter,
  };
}

/**
 * 执行三变成一爻
 * @param lineIndex 爻位索引(0-5)
 * @param choices 用户三次选择的左余数 [变1, 变2, 变3]
 */
export function performLine(lineIndex: number, choices: [number, number, number]): Line {
  let total = INITIAL_TOTAL;
  const changes: ChangeResult[] = [];

  for (let i = 0; i < 3; i++) {
    const result = performChange(total, choices[i]);
    result.changeIndex = i;
    changes.push(result);
    total = result.totalAfter;
  }

  // 过揲法：三变后剩余策数除以4，得6/7/8/9
  const value = total / 4;
  if (value !== 6 && value !== 7 && value !== 8 && value !== 9) {
    throw new Error(`计算异常：三变后策数${total}，除以4得${value}，不是合法爻值`);
  }

  const v = value as 6 | 7 | 8 | 9;
  const isChanging = v === 6 || v === 9;
  let yinYang: '阴' | '阳';
  let lineType: LineType;

  switch (v) {
    case 9: yinYang = '阳'; lineType = '老阳'; break;
    case 8: yinYang = '阴'; lineType = '少阴'; break;
    case 7: yinYang = '阳'; lineType = '少阳'; break;
    case 6: yinYang = '阴'; lineType = '老阴'; break;
  }

  return {
    position: lineIndex as 0 | 1 | 2 | 3 | 4 | 5,
    value: v,
    isChanging,
    yinYang,
    lineType,
  };
}

/**
 * 根据六爻生成卦象结果（含本卦、变卦、朱熹断法指引）
 */
export function buildHexagramResult(lines: Line[], _question: string): HexagramResult {
  // 本卦的六爻值（从下到上，用7/8转阴阳）
  const originalBinary = lines.map(l => l.yinYang === '阳' ? 1 : 0) as [number, number, number, number, number, number];
  const originalHex = getHexagramByLines(originalBinary);

  // 变卦：动爻阴阳反转
  const changedBinary = lines.map(l => {
    if (l.isChanging) return l.yinYang === '阳' ? 0 : 1;
    return l.yinYang === '阳' ? 1 : 0;
  }) as [number, number, number, number, number, number];

  const changingLines = lines.filter(l => l.isChanging).map(l => l.position) as (0|1|2|3|4|5)[];
  let changedHex = null;
  let judgmentMethod = '';
  let primaryText = '';

  if (changingLines.length > 0) {
    changedHex = getHexagramByLines(changedBinary);
  }

  // 朱熹《易学启蒙》变爻占法
  const lineNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  switch (changingLines.length) {
    case 0:
      judgmentMethod = '六爻皆不变，以本卦卦辞断';
      primaryText = `${originalHex.chineseName}卦辞：${originalHex.judgment}`;
      break;
    case 1: {
      const idx = changingLines[0];
      judgmentMethod = `一爻变，以本卦${lineNames[idx]}爻辞断`;
      primaryText = `${originalHex.chineseName}${lineNames[idx]}：${originalHex.lines[idx].text}`;
      break;
    }
    case 2: {
      const sorted = [...changingLines].sort((a, b) => b - a);
      const hi = sorted[0], lo = sorted[1];
      judgmentMethod = `二爻变，以本卦二变爻辞断，以上爻（${lineNames[hi]}）为主`;
      primaryText = `${originalHex.chineseName}${lineNames[hi]}：${originalHex.lines[hi].text}\n${originalHex.chineseName}${lineNames[lo]}：${originalHex.lines[lo].text}`;
      break;
    }
    case 3:
      judgmentMethod = '三爻变，以本卦卦辞为贞（体），变卦卦辞为悔（用），兼占二卦卦辞';
      primaryText = `${originalHex.chineseName}卦辞：${originalHex.judgment}\n${changedHex!.chineseName}卦辞：${changedHex!.judgment}`;
      break;
    case 4: {
      const unchanged = ([0,1,2,3,4,5] as const).filter(i => !changingLines.includes(i));
      const sorted = [...unchanged].sort((a, b) => a - b);
      const lowIdx = sorted[0] as 0|1|2|3|4|5;
      const highIdx = sorted[1] as 0|1|2|3|4|5;
      judgmentMethod = `四爻变，以变卦二不变爻辞断，以下爻（${lineNames[lowIdx]}）为主`;
      primaryText = `${changedHex!.chineseName}${lineNames[highIdx]}：${changedHex!.lines[highIdx].text}\n${changedHex!.chineseName}${lineNames[lowIdx]}：${changedHex!.lines[lowIdx].text}`;
      break;
    }
    case 5: {
      const unchanged = ([0,1,2,3,4,5] as const).filter(i => !changingLines.includes(i))[0] as 0|1|2|3|4|5;
      judgmentMethod = `五爻变，以变卦不变爻（${lineNames[unchanged]}）爻辞断`;
      primaryText = `${changedHex!.chineseName}${lineNames[unchanged]}：${changedHex!.lines[unchanged].text}`;
      break;
    }
    case 6:
      if (originalHex.chineseName === '乾' || originalHex.chineseName === '坤') {
        judgmentMethod = '六爻皆变（乾坤），乾用九、坤用六';
        primaryText = originalHex.chineseName === '乾'
          ? '用九：见群龙无首，吉。'
          : '用六：利永贞。';
      } else {
        judgmentMethod = '六爻皆变，以变卦卦辞断';
        primaryText = `${changedHex!.chineseName}卦辞：${changedHex!.judgment}`;
      }
      break;
  }

  return {
    originalHexagram: originalHex,
    changedHexagram: changedHex,
    lines,
    changingLines,
    judgmentMethod,
    primaryText,
  };
}

export const LINE_POSITION_NAMES = ['初', '二', '三', '四', '五', '上'];
export const LINE_VALUE_NAMES: Record<number, string> = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };

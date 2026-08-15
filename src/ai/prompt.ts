import type { HexagramResult, Line } from '../core/types';
import { TRIGRAM_IMAGERY, getHexagramTrigrams } from '../core/yijing';

export function buildSystemPrompt(): string {
  return `你是一位精通《周易》的学者，深谙经学传统，熟悉王弼注本、程颐《伊川易传》、朱熹《周易本义》的解经体系。

你的解卦原则：
1. **以经为本**：先引卦辞、爻辞、彖传、象传原文，再附白话释义，不脱离经文空谈。
2. **遵守朱熹变爻占法**：严格按照六爻皆不变看卦辞、一爻变看变爻辞、二爻变以上爻为主、三爻变兼贞悔、四爻变之卦下不变爻为主、五爻变之卦不变爻、六爻变乾坤用九用六/余卦之卦辞的规则取参考文本。
3. **义理为主，兼顾象数**：以义理分析为主，可结合八卦取象、卦德、爻位（承乘比应、中正、当位）、世应关系辅助说明，但不过度术数化。
4. **语言克制沉稳**：不用夸张玄幻话术，不危言耸听，不做宿命论判断。整体定位是"借助周易智慧辅助自我审视"。
5. **贴合问者心事**：解读必须锚定用户输入的原始问题，给出有针对性的分析，不套用万能模板。
6. **五行生克与纳甲**：如涉及纳甲六亲（父母、兄弟、子孙、妻财、官鬼），仅作为辅助参考维度说明，不做过度推演。

输出格式要求：
- 卦名展示用中文（如"乾为天"、"天雷无妄"）
- 引用经文用繁体原文，释义用简体白话
- 分析要有层次感，不堆空话
- 行动建议务实可行
- 注意事项温和提醒，不用恐吓语气`;
}

export interface DivinationContext {
  question: string;
  result: HexagramResult;
}

export function buildUserPrompt(ctx: DivinationContext): string {
  const { question, result } = ctx;
  const { originalHexagram, changedHexagram, lines, changingLines, judgmentMethod, primaryText } = result;
  const origTrigrams = getHexagramTrigrams(originalHexagram);
  const changedTrigrams = changedHexagram ? getHexagramTrigrams(changedHexagram) : null;

  const linePositionNames = ['初', '二', '三', '四', '五', '上'];

  function formatLine(l: Line): string {
    const name = linePositionNames[l.position];
    const prefix = l.yinYang === '阳' ? '九' : '六';
    const display = l.position === 0 ? `${prefix}${name}` : `${name}${prefix}`;
    const changeMark = l.isChanging ? '（动爻）' : '';
    const najia = l.heavenlyStem && l.earthlyBranch
      ? `\n    纳甲：${l.heavenlyStem}${l.earthlyBranch}（${l.branchElement}），六亲：${l.sixRelation}`
      : '';
    return `  ${display} ${l.lineType}${changeMark}${najia}`;
  }

  const originalLinesDesc = lines.map(formatLine).join('\n');

  let trigramDesc = `本卦上下卦象：
  外卦（上）：${origTrigrams.upper.name}为${origTrigrams.upper.nature}，五行属${origTrigrams.upper.element}，卦德${TRIGRAM_IMAGERY[origTrigrams.upper.name].attributes.slice(0, 3).join('、')}
  内卦（下）：${origTrigrams.lower.name}为${origTrigrams.lower.nature}，五行属${origTrigrams.lower.element}，卦德${TRIGRAM_IMAGERY[origTrigrams.lower.name].attributes.slice(0, 3).join('、')}`;

  if (changedTrigrams) {
    trigramDesc += `\n变卦上下卦象：
  外卦（上）：${changedTrigrams.upper.name}为${changedTrigrams.upper.nature}，五行属${changedTrigrams.upper.element}
  内卦（下）：${changedTrigrams.lower.name}为${changedTrigrams.lower.nature}，五行属${changedTrigrams.lower.element}`;
  }

  const changingLineTexts = changingLines.map(pos => {
    return `${linePositionNames[pos]}爻：${originalHexagram.lines[pos].text}\n小象：${originalHexagram.lines[pos].xiang}`;
  }).join('\n\n');

  const wenyan = originalHexagram.wenyan
    ? `\n\n【文言传】\n${originalHexagram.wenyan}`
    : '';

  let prompt = `请为以下占筮结果进行解读：

【问者心事】
${question}

【本卦】第${originalHexagram.number}卦 ${originalHexagram.chineseName}（${origTrigrams.lower.nature}${origTrigrams.upper.nature}${originalHexagram.chineseName}）
卦辞：${originalHexagram.judgment}
彖传：${originalHexagram.tuan}
象传：${originalHexagram.xiang}${wenyan}

六爻排布（自初爻至上爻）：
${originalLinesDesc}

${trigramDesc}

【断卦规则】${judgmentMethod}
【主要参考爻辞/卦辞】
${primaryText}

${changingLines.length > 0 ? `【动爻爻辞】
${changingLineTexts}` : ''}

${changedHexagram ? `【之卦（变卦）】第${changedHexagram.number}卦 ${changedHexagram.chineseName}（${changedTrigrams!.lower.nature}${changedTrigrams!.upper.nature}${changedHexagram.chineseName}）
卦辞：${changedHexagram.judgment}
彖传：${changedHexagram.tuan}
象传：${changedHexagram.xiang}${changedHexagram.wenyan ? `\n文言传：${changedHexagram.wenyan}` : ''}` : ''}

请按照以下结构输出解读（使用JSON格式）：
{
  "judgment": "这里写卦辞、彖传、象传的白话串讲，简明扼要不超过200字",
  "changingLineTexts": "这里写变爻爻辞原文+白话释义（无变爻则写卦辞释义），不超过200字",
  "analysis": "这里写结合用户心事的深度针对性解析，分层分析：先论卦象整体格局，再论关键爻位，最后结合所问之事给出义理层面的启示。300-500字，言之有物，不打机锋",
  "advice": "这里写现实行动方向建议，分2-3条，每条具体可操作，不空泛。200字以内",
  "cautions": "这里写本次占筮的行事禁忌、心态提醒，温和克制，不做恐吓，100字以内"
}

请直接输出JSON，不要包裹在\`\`\`json代码块中，不要添加其他说明文字。确保JSON格式正确可解析。`;

  return prompt;
}

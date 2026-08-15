import type { DivinationReading } from '../core/types';
import type { DivinationContext } from './prompt';
import { buildSystemPrompt, buildUserPrompt } from './prompt';

interface LLMConfig {
  apiKey: string;
  baseURL: string;
  model: string;
}

function getFileConfig(): Partial<LLMConfig> {
  const globalCfg = (window as any).__DIVINATION_CONFIG__;
  if (!globalCfg) return {};
  const key = typeof globalCfg.apiKey === 'string' ? globalCfg.apiKey.trim() : '';
  const isPlaceholder = !key || key.includes('在这里填入') || key.length < 10;
  return {
    apiKey: isPlaceholder ? '' : key,
    baseURL: typeof globalCfg.baseURL === 'string' && globalCfg.baseURL.trim() ? globalCfg.baseURL.trim() : '',
    model: typeof globalCfg.model === 'string' && globalCfg.model.trim() ? globalCfg.model.trim() : '',
  };
}

const FILE_CONFIG = getFileConfig();

const DEFAULT_CONFIG: LLMConfig = {
  apiKey: localStorage.getItem('divination_api_key') || FILE_CONFIG.apiKey || '',
  baseURL: localStorage.getItem('divination_base_url') || FILE_CONFIG.baseURL || 'https://ark.cn-beijing.volces.com/api/v3',
  model: localStorage.getItem('divination_model') || FILE_CONFIG.model || 'doubao-pro-32k',
};

export function saveConfig(config: Partial<LLMConfig>) {
  if (config.apiKey) {
    localStorage.setItem('divination_api_key', config.apiKey);
    DEFAULT_CONFIG.apiKey = config.apiKey;
  }
  if (config.baseURL) {
    localStorage.setItem('divination_base_url', config.baseURL);
    DEFAULT_CONFIG.baseURL = config.baseURL;
  }
  if (config.model) {
    localStorage.setItem('divination_model', config.model);
    DEFAULT_CONFIG.model = config.model;
  }
}

export function getConfig(): LLMConfig {
  return { ...DEFAULT_CONFIG };
}

export function hasConfig(): boolean {
  return !!DEFAULT_CONFIG.apiKey;
}

export async function callLLM(ctx: DivinationContext): Promise<DivinationReading> {
  if (!DEFAULT_CONFIG.apiKey) {
    return getOfflineReading(ctx);
  }

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(ctx);

  try {
    const response = await fetch(`${DEFAULT_CONFIG.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEFAULT_CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: DEFAULT_CONFIG.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API请求失败(${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('API返回内容为空');

    return parseLLMResponse(content, ctx);
  } catch (err) {
    console.warn('LLM调用失败，使用离线解读:', err);
    return getOfflineReading(ctx);
  }
}

function parseLLMResponse(content: string, ctx: DivinationContext): DivinationReading {
  const { result } = ctx;
  const orig = result.originalHexagram;
  const chg = result.changedHexagram;
  const lineNames = ['初', '二', '三', '四', '五', '上'];

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const json = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    if (json) {
      return {
        originalName: orig.chineseName,
        changedName: chg?.chineseName || null,
        judgment: json.judgment || '',
        changingLineTexts: json.changingLineTexts || '',
        analysis: json.analysis || '',
        advice: json.advice || '',
        cautions: json.cautions || '',
        disclaimer: '本分析仅作为自我思考参考，重大现实抉择请理性权衡。',
      };
    }
  } catch {
    // fallthrough to offline
  }

  return {
    originalName: orig.chineseName,
    changedName: chg?.chineseName || null,
    judgment: orig.judgment,
    changingLineTexts: result.changingLines.length > 0
      ? result.changingLines.map(p => `${lineNames[p]}爻：${orig.lines[p].text}`).join('\n')
      : '无动爻，以卦辞为主',
    analysis: content.slice(0, 800),
    advice: '请结合卦象义理，审慎思量后再做决定。',
    cautions: '占筮仅供参考，切勿迷信。',
    disclaimer: '本分析仅作为自我思考参考，重大现实抉择请理性权衡。',
  };
}

function getOfflineReading(ctx: DivinationContext): DivinationReading {
  const { result, question } = ctx;
  const orig = result.originalHexagram;
  const chg = result.changedHexagram;

  let analysis = `您所占得「${orig.chineseName}」卦。${orig.xiang.replace('君子以', '君子观此卦象，当').replace(/。$/, '')}。\n\n`;
  analysis += `卦辞「${orig.judgment.replace(/^[^\uff1a]+[\uff1a:]/, '').slice(0, 50)}」，`;
  analysis += `此卦昭示：${buildBasicAnalysis(orig)}。\n\n`;
  analysis += `就您所问「${question}」而言，`;
  analysis += buildQuestionAnalysis(result);

  return {
    originalName: orig.chineseName,
    changedName: chg?.chineseName || null,
    judgment: orig.judgment,
    changingLineTexts: result.changingLines.length > 0
      ? result.changingLines.map(p => `${['初','二','三','四','五','上'][p]}爻：${orig.lines[p].text}\n${orig.lines[p].xiang}`).join('\n\n')
      : '六爻皆静，以卦辞为断。' + orig.judgment,
    analysis,
    advice: buildAdvice(result),
    cautions: buildCautions(result),
    disclaimer: '本分析仅作为自我思考参考，重大现实抉择请理性权衡。如需要更详尽的AI解读，请配置大模型API Key。',
  };
}

function buildBasicAnalysis(hex: any): string {
  const map: Record<string, string> = {
    '乾': '天道刚健，运转不息，宜自强不息、积极进取',
    '坤': '地势厚载，包容柔顺，宜厚德载物、顺势而为',
    '屯': '万物始生，艰难初创，宜坚定心志、缓图渐进',
    '蒙': '蒙稚待启，宜求师问学、果行育德',
    '需': '须待时机，饮食宴乐，宜耐心等待、不急躁冒进',
    '讼': '争讼非善，宜谋始作事、反省自身',
    '师': '兴师动众，宜以正律众、选贤任能',
    '比': '亲比相辅，宜择善而从、相亲相辅',
    '小畜': '小有积畜，密云不雨，宜蓄养待时',
    '履': '履虎尾而不咥人，宜慎行守礼、辨上下定民志',
    '泰': '天地交泰，小往大来，宜把握通泰之时',
    '否': '天地不交，闭塞不通，宜俭德辟难、不可荣以禄',
    '同人': '同人于野，利涉大川，宜扩大胸襟、与人同和',
    '大有': '大有收获，柔得尊位，宜遏恶扬善、顺天休命',
    '谦': '谦尊而光，卑不可逾，六爻皆吉，宜保持谦逊',
    '豫': '顺以动豫，宜顺时而动、但不可逸豫',
    '随': '随时而动，宜向晦入宴息、择善而从',
    '蛊': '拯弊治乱，宜干父之蛊、振民育德',
    '临': '以上临下，教思无穷，宜亲临督导、保民无疆',
    '观': '观民设教，宜省方观俗、盥而不荐',
    '噬嗑': '啮合去梗，利用狱，宜明罚敕法',
    '贲': '文饰修饰，柔来文刚，宜明庶政、无敢折狱',
    '剥': '阴气剥阳，不利有攸往，宜厚下安宅、顺势待复',
    '复': '一阳来复，见天地之心，宜顺动养阳',
    '无妄': '天雷无妄，不利有攸往，宜顺应天道、不妄为',
    '大畜': '大有畜积，刚健笃实，宜多识前言往行',
    '颐': '颐养正道，节饮食慎言语，宜养贤以及万民',
    '大过': '大为过甚，泽水灭木，宜独立不惧、遁世无闷',
    '坎': '重险相连，维心亨，宜常德行习教事',
    '离': '明两作离，大人继明照四方，宜柔顺中正',
    '咸': '山上有泽，感而遂通，宜以虚受人',
    '恒': '雷风恒久，不易方，宜立不易方、久于其道',
    '遁': '天下有山，遁而亨，宜远小人、不恶而严',
    '大壮': '雷在天上，大者壮也，宜非礼弗履',
    '晋': '明出地上，顺而丽乎大明，宜自昭明德',
    '明夷': '明入地中，莅众用晦而明，宜晦藏其明',
    '家人': '风自火出，言有物行有恒，宜正家道',
    '睽': '火泽相违，小事吉，宜以同而异',
    '蹇': '山上有水，险难在前，宜反身修德',
    '解': '雷雨作解，赦过宥罪，宜及时舒解',
    '损': '损下益上，惩忿窒欲，宜损过就中',
    '益': '损上益下，见善则迁有过则改，宜兴利除弊',
    '夬': '刚决柔，健而说，宜施禄及下、居德则忌',
    '姤': '天下有风，女壮勿用取女，宜相遇以正',
    '萃': '泽上于地，聚以正，宜除戎器戒不虞',
    '升': '地中生木，顺德积小以高大，宜顺势升进',
    '困': '泽无水，致命遂志，宜穷而不失其所',
    '井': '木上有水，劳民劝相，宜修德养民',
    '革': '泽中有火，革故鼎新，宜顺天应人',
    '鼎': '木上有火，正位凝命，宜革故取新',
    '震': '洊雷震，恐惧修省，宜惊惧自省',
    '艮': '兼山艮，思不出位，宜时止则止、时行则行',
    '渐': '山上有木，循序渐进，宜居贤德善俗',
    '归妹': '泽上有雷，征凶无攸利，宜永终知敝',
    '丰': '雷电皆至，折狱致刑，宜日中则昃、持盈保泰',
    '旅': '山上有火，明慎用刑不留狱，宜柔顺谦亨',
    '巽': '随风巽，申命行事，宜柔顺谦逊',
    '兑': '丽泽兑，朋友讲习，宜和悦而正',
    '涣': '风行水上，享于帝立庙，宜聚散合离',
    '节': '泽上有水，制数度议德行，宜节制有度',
    '中孚': '泽上有风，议狱缓死，宜诚信中心',
    '小过': '山上有雷，不宜上宜下，宜小事过、恭俭哀',
    '既济': '水在火上，思患预防，宜守成防乱',
    '未济': '火在水上，慎辨物居方，宜谨慎未竟',
  };
  return map[hex.chineseName] || '此卦蕴含天地变化之理，宜深思象辞义理';
}

function buildQuestionAnalysis(result: any): string {
  const changingCount = result.changingLines.length;
  if (changingCount === 0) {
    return '本卦无动爻，当以卦辞大义为主要参考。卦不变则事稳，宜守常道，静观其变，不宜躁动。';
  }
  if (changingCount === 1) {
    return '有一爻独发，此爻正是事情的关键变化所在。爻辞所昭示的吉凶悔吝，恰是当下处境的真实写照，宜反复玩味此爻之义。';
  }
  if (changingCount === 2) {
    return '两爻俱动，事情正处于转折变化之中，当以本卦上爻辞为主、下爻辞为辅，体察变化之方向。';
  }
  if (changingCount === 3) {
    return '三爻齐动，卦气丕变，本卦为贞为体，之卦为悔为用，事情正面临重大转折，当兼体用二卦之义而深思。';
  }
  return '动爻较多，变化剧烈，事情头绪繁复。当以变卦为主、本卦为辅，理清主次，沉着应对。';
}

function buildAdvice(result: any): string {
  const advices: string[] = [];
  advices.push('静下心来，反复品读卦辞爻辞，让经典的智慧照见当下的处境。');
  if (result.changingLines.length > 0) {
    advices.push('关注动爻所示的变化信号，顺势而为，不可逆势强为。');
  } else {
    advices.push('卦象安静，此时不宜主动求变，当守正待时。');
  }
  advices.push('重要决定不要急于一时，结合理性分析与内心直觉再做判断。');
  return advices.map((a, i) => `${i + 1}. ${a}`).join('\n');
}

function buildCautions(result: any): string {
  let caution = '易为君子谋，不为小人谋。心存正念，则卦象示吉；若行邪道，虽吉亦凶。';
  if (result.changingLines.length >= 3) {
    caution += ' 变动较多之际，尤需冷静，切忌冲动决策。';
  }
  return caution;
}

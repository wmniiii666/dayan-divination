import { performChange, buildHexagramResult, LINE_POSITION_NAMES, LINE_VALUE_NAMES } from '../core/divination';
import { getHexagramTrigrams, assignNajia, getHexagramByLines } from '../core/yijing';
import type { Line, HexagramResult, ChangeResult } from '../core/types';
import { callLLM, saveConfig, getConfig, hasConfig } from '../ai/llm';
import type { DivinationReading } from '../core/types';

type Screen = 'home' | 'settings' | 'divining' | 'result';

interface AppState {
  screen: Screen;
  question: string;
  lines: Line[];
  currentLine: number;
  currentChange: number;
  currentStage: 'idle' | 'fener' | 'guayi' | 'diesi_left' | 'diesi_right' | 'guiqi' | 'line_result';
  changeHistory: ChangeResult[];
  totalStalks: number;
  lastChange: ChangeResult | null;
  animating: boolean;
  result: HexagramResult | null;
  reading: DivinationReading | null;
  isLoading: boolean;
}

const state: AppState = {
  screen: 'home',
  question: '',
  lines: [],
  currentLine: 0,
  currentChange: 0,
  currentStage: 'idle',
  changeHistory: [],
  totalStalks: 49,
  lastChange: null,
  animating: false,
  result: null,
  reading: null,
  isLoading: false,
};

const $app = document.querySelector<HTMLDivElement>('#app')!;

// ============ SVG卦象绘制 ============

function renderHexagramSVG(lines: Line[], width: number = 80, height: number = 120, changingOnly: boolean = false): string {
  const lineHeight = height / 7;
  const lineThickness = lineHeight * 0.45;
  const gap = lineThickness * 0.6;
  const strokeColor = 'var(--text-primary)';
  const goldColor = 'var(--gold)';
  const animDurationSec = 0.8;

  let svg = `<svg class="hexagram-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">`;

  for (let i = 5; i >= 0; i--) {
    const y = (5 - i) * lineHeight + lineHeight * 0.5;
    const line = lines[i];
    const isYang = line.yinYang === '阳';
    const isChanging = line.isChanging;
    const opacity = changingOnly && !isChanging ? 0.2 : 1;

    if (isYang) {
      svg += `<rect x="${width * 0.05}" y="${y - lineThickness / 2}" width="${width * 0.9}" height="${lineThickness}" rx="${lineThickness / 3}" fill="${strokeColor}" opacity="${opacity}">`;
      if (isChanging) {
        svg += `<animate attributeName="opacity" values="${opacity};${opacity * 0.6};${opacity}" dur="2s" repeatCount="indefinite"/>`;
      }
      svg += `</rect>`;
    } else {
      const halfW = (width * 0.9 - gap) / 2;
      svg += `<rect x="${width * 0.05}" y="${y - lineThickness / 2}" width="${halfW}" height="${lineThickness}" rx="${lineThickness / 3}" fill="${strokeColor}" opacity="${opacity}"/>`;
      svg += `<rect x="${width * 0.05 + halfW + gap}" y="${y - lineThickness / 2}" width="${halfW}" height="${lineThickness}" rx="${lineThickness / 3}" fill="${strokeColor}" opacity="${opacity}"/>`;
    }

    if (isChanging) {
      const cx = width / 2;
      const cy = y;
      svg += `<circle cx="${cx}" cy="${cy}" r="${lineThickness * 0.6}" fill="none" stroke="${goldColor}" stroke-width="1.5" opacity="0.8">`;
      svg += `<animate attributeName="r" values="${lineThickness * 0.4};${lineThickness * 0.8};${lineThickness * 0.4}" dur="${animDurationSec * 2}s" repeatCount="indefinite"/>`;
      svg += `</circle>`;
    }
  }

  svg += `</svg>`;
  return svg;
}

// ============ 蓍草可视化 ============

function renderYarrowStalks(total: number, stage: string, change?: ChangeResult): string {
  const maxDisplay = 49;
  const displayCount = Math.min(total, maxDisplay);
  let html = '<div class="yarrow-stage">';

  if (stage === 'idle' || stage === 'fener') {
    html += '<div class="yarrow-pile" style="justify-content:center;left:50%;transform:translateX(-50%);width:100%;">';
    for (let i = 0; i < displayCount; i++) {
      const rot = (Math.random() - 0.5) * 30;
      const x = (Math.random() - 0.5) * 80;
      const delay = Math.random() * 0.5;
      html += `<div class="yarrow-stalk" style="--rot:${rot}deg;left:calc(50% + ${x}px);transform:rotate(${rot}deg);animation:stalkDrop 0.5s ${delay}s both;"></div>`;
    }
    html += '</div>';
  } else if (change) {
    const { leftCount, rightCount, leftRemainder, rightRemainder } = change;
    const showLeft = stage !== 'guayi';
    const showRight = stage !== 'guayi';
    const showHangOne = stage === 'guayi' || stage === 'diesi_left' || stage === 'diesi_right' || stage === 'guiqi' || stage === 'line_result';
    const showRemainders = stage === 'guiqi' || stage === 'line_result';

    if (showLeft) {
      const leftDisplay = Math.min(leftCount, 25);
      html += '<div class="yarrow-pile left" style="left:15%;">';
      for (let i = 0; i < leftDisplay; i++) {
        const rot = (Math.random() - 0.5) * 20;
        const x = (i / leftDisplay - 0.5) * 40;
        html += `<div class="yarrow-stalk" style="--rot:${rot}deg;transform:rotate(${rot}deg) translateX(${x}px);animation:stalkDrop 0.6s ${i * 0.01}s both;"></div>`;
      }
      if (leftCount > leftDisplay) {
        html += `<div style="position:absolute;font-size:0.7rem;color:var(--text-dim);bottom:-20px;left:50%;transform:translateX(-50%);">${leftCount}策</div>`;
      }
      html += '</div>';
    }

    if (showHangOne) {
      html += '<div class="yarrow-stalk hang-one"></div>';
    }

    if (showRight) {
      const rightDisplay = Math.min(rightCount - 1, 25);
      html += '<div class="yarrow-pile right" style="right:15%;">';
      for (let i = 0; i < rightDisplay; i++) {
        const rot = (Math.random() - 0.5) * 20;
        const x = (i / rightDisplay - 0.5) * 40;
        html += `<div class="yarrow-stalk" style="--rot:${rot}deg;transform:rotate(${rot}deg) translateX(${x}px);animation:stalkDrop 0.6s ${i * 0.01 + 0.2}s both;"></div>`;
      }
      if (rightCount - 1 > rightDisplay) {
        html += `<div style="position:absolute;font-size:0.7rem;color:var(--text-dim);bottom:-20px;left:50%;transform:translateX(-50%);">${rightCount - 1}策</div>`;
      }
      html += '</div>';
    }

    if (showRemainders) {
      html += '<div class="yarrow-remainder visible">';
      html += '<div class="remainder-group"><span class="remainder-label">左余</span>';
      for (let i = 0; i < leftRemainder; i++) {
        html += '<div class="remainder-stalk"></div>';
      }
      html += '</div>';
      html += '<div class="remainder-group"><span class="remainder-label">挂一</span>';
      html += '<div class="remainder-stalk"></div>';
      html += '</div>';
      html += '<div class="remainder-group"><span class="remainder-label">右余</span>';
      for (let i = 0; i < rightRemainder; i++) {
        html += '<div class="remainder-stalk"></div>';
      }
      html += '</div>';
      html += '</div>';
    }
  }

  if (stage === 'line_result' && change) {
    html += '<div class="result-badge visible">';
    const lineValue = change.totalAfter / 4;
    html += `<span class="big-number">${lineValue}</span>`;
    html += `<span class="label">${LINE_VALUE_NAMES[change.totalAfter / 4]}</span>`;
    html += '</div>';
  }

  html += '</div>';
  return html;
}

// ============ 页面渲染 ============

function render() {
  // 背景装饰
  let bgDecor = `
    <svg class="mountain-bg" viewBox="0 0 1200 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M0,200 L0,140 Q150,80 300,120 Q450,60 600,100 Q750,40 900,90 Q1050,50 1200,110 L1200,200 Z" fill="var(--ink-faint)" opacity="0.3"/>
      <path d="M0,200 L0,160 Q200,110 400,145 Q600,90 800,135 Q1000,100 1200,150 L1200,200 Z" fill="var(--ink-faint)" opacity="0.2"/>
    </svg>
  `;

  let content = '';
  switch (state.screen) {
    case 'home':
      content = renderHome();
      break;
    case 'settings':
      content = renderSettings();
      break;
    case 'divining':
      content = renderDivining();
      break;
    case 'result':
      content = renderResult();
      break;
  }

  $app.innerHTML = `
    ${bgDecor}
    <div class="scroll-container">
      <div class="page">${content}</div>
    </div>
  `;

  bindEvents();
}

function renderHome(): string {
  return `
    <div class="home-header">
      <h1 class="home-title">大衍筮法</h1>
      <p class="home-subtitle">周易 · 正脉起卦</p>
      <div class="seal">易</div>
    </div>
    <div class="intro-text">
      <p>大衍之数五十，其用四十有九。<br>
      分而为二以象两，挂一以象三，<br>
      揲之以四以象四时，归奇于扐以象闰。<br>
      五岁再闰，故再扐而后挂。</p>
      <p style="margin-top:1rem;font-size:0.85rem;color:var(--text-dim);">
      静心诚念，专注所问之事，<em>手动分策</em>，十有八变而成卦。</p>
    </div>
    <div class="question-section">
      <label class="question-label">请输入您所占问之事</label>
      <div class="question-input-wrap">
        <textarea
          class="question-input"
          id="question-input"
          placeholder="例如：事业方向如何抉择？这段感情是否继续？近期有无灾咎？……请静心专注于所问之事。"
          maxlength="200"
        >${escapeHtml(state.question)}</textarea>
        <div class="char-count"><span id="char-count">${state.question.length}</span>/200</div>
      </div>
      <button class="btn-primary" id="start-btn" ${state.question.trim().length < 2 ? 'disabled' : ''}>
        开启占筮
      </button>
      <span class="settings-link" id="settings-link">⚙ API设置${hasConfig() ? '（已配置）' : ''}</span>
    </div>
  `;
}

function renderSettings(): string {
  const cfg = getConfig();
  return `
    <div class="settings-panel">
      <h2>API 设置</h2>
      <p style="text-align:center;color:var(--text-dim);font-size:0.85rem;margin-bottom:2rem;line-height:1.8;">
        配置大模型API以获取更精准的AI解卦。<br>推荐使用火山引擎·豆包API（方舟平台）。<br>如不配置，将使用内置离线解读。
      </p>
      <div class="form-group">
        <label>API Key</label>
        <input type="password" id="cfg-key" value="${cfg.apiKey}" placeholder="输入您的API Key" />
        <div class="form-hint">Key仅存储在本地浏览器，不上传任何服务器。</div>
      </div>
      <div class="form-group">
        <label>API Base URL</label>
        <input type="text" id="cfg-url" value="${cfg.baseURL}" placeholder="https://ark.cn-beijing.volces.com/api/v3" />
        <div class="form-hint">默认使用火山引擎方舟平台地址，兼容OpenAI格式。</div>
      </div>
      <div class="form-group">
        <label>模型名称</label>
        <input type="text" id="cfg-model" value="${cfg.model}" placeholder="doubao-pro-32k" />
      </div>
      <div style="display:flex;gap:1rem;margin-top:2rem;">
        <button class="btn-primary" id="cfg-save" style="margin:0;flex:1;">保存</button>
        <button class="btn-secondary" id="cfg-back">返回</button>
      </div>
      <div style="margin-top:2rem;padding:1rem;background:rgba(255,255,255,0.02);border-radius:2px;">
        <p style="font-size:0.8rem;color:var(--text-dim);line-height:1.8;">
          <strong style="color:var(--gold-dim);">获取API Key步骤：</strong><br>
          1. 访问火山引擎方舟控制台（console.volcengine.com/ark）<br>
          2. 注册/登录后开通"豆包"模型服务<br>
          3. 创建API Key并填入上方<br>
          4. 模型可用 doubao-pro-32k 或 doubao-lite-32k
        </p>
      </div>
    </div>
  `;
}

function getStageInstruction(): { label: string; hint: string } {
  const lineName = LINE_POSITION_NAMES[state.currentLine];
  const changeNum = state.currentChange + 1;
  const totalBefore = state.totalStalks;

  switch (state.currentStage) {
    case 'idle':
      return { label: `${lineName}爻｜第${changeNum}变 · 准备`, hint: '准备四十九策，静心诚意' };
    case 'fener':
      return { label: `${lineName}爻｜第${changeNum}变 · 分二`, hint: `<span class="highlight">请将手中策数随意分为左右两堆</span>` };
    case 'guayi':
      return { label: `${lineName}爻｜第${changeNum}变 · 挂一`, hint: `<span class="highlight">请从右侧取出一根单独放置（挂一）</span>` };
    case 'diesi_left':
      return { label: `${lineName}爻｜第${changeNum}变 · 揲四（左）`, hint: `<span class="highlight">以四根一组清点左侧，取其余数</span><br><span style="font-size:0.85rem;">当前共 ${totalBefore} 策，左堆已分。请凭直觉选择余几。</span>` };
    case 'diesi_right':
      return { label: `${lineName}爻｜第${changeNum}变 · 揲四（右）`, hint: `左堆余数已记，<span class="highlight">清点右堆，记其余数</span>` };
    case 'guiqi':
      return { label: `${lineName}爻｜第${changeNum}变 · 归奇`, hint: `挂扐之策归并，余策进入下一变` };
    case 'line_result':
      return { label: `${lineName}爻成`, hint: `` };
    default:
      return { label: '', hint: '' };
  }
}

function renderDivining(): string {
  const totalSteps = 18;
  const currentStep = state.currentLine * 3 + state.currentChange + (state.currentStage !== 'line_result' && state.currentStage !== 'idle' ? 1 : 0);
  const progress = Math.min((currentStep / totalSteps) * 100, 100);

  const dots = [];
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 3; j++) {
      let cls = 'progress-dot';
      if (i < state.currentLine || (i === state.currentLine && j < state.currentChange)) {
        cls += ' done';
      } else if (i === state.currentLine && j === state.currentChange && state.currentStage !== 'idle') {
        cls += ' active';
      }
      dots.push(`<div class="${cls}" title="${LINE_POSITION_NAMES[i]}爻第${j+1}变"></div>`);
    }
  }

  const instruction = getStageInstruction();
  const stalks = renderYarrowStalks(state.totalStalks, state.currentStage, state.lastChange || undefined);

  let choiceArea = '';
  if (state.currentStage === 'diesi_left') {
    choiceArea = `
      <div class="choice-area fade-in">
        <div class="choice-hint">左堆揲四，余几？</div>
        <div class="choice-buttons">
          <button class="choice-btn" data-choice="1">一</button>
          <button class="choice-btn" data-choice="2">二</button>
          <button class="choice-btn" data-choice="3">三</button>
          <button class="choice-btn" data-choice="4">四</button>
        </div>
      </div>
    `;
  } else if (state.currentStage === 'diesi_right') {
    choiceArea = `
      <div class="choice-area fade-in">
        <div class="choice-hint">右堆揲四，余几？（系统已根据左堆余数计算得出）</div>
        <button class="confirm-btn" id="confirm-right">确认右堆余数</button>
      </div>
    `;
  } else if (state.currentStage === 'fener') {
    choiceArea = `
      <div class="choice-area fade-in">
        <button class="confirm-btn" id="confirm-fener">分而为二</button>
      </div>
    `;
  } else if (state.currentStage === 'guayi') {
    choiceArea = `
      <div class="choice-area fade-in">
        <button class="confirm-btn" id="confirm-guayi">挂一</button>
      </div>
    `;
  } else if (state.currentStage === 'guiqi') {
    const isLastChange = state.currentChange === 2;
    choiceArea = `
      <div class="choice-area fade-in">
        <div class="step-result">挂扐共 <span class="val">${state.lastChange?.remainderTotal}</span> 策，余策 <span class="val">${state.lastChange?.totalAfter}</span> 策</div>
        <button class="confirm-btn" id="confirm-guiqi">${isLastChange ? '成爻' : '进入下一变'}</button>
      </div>
    `;
  } else if (state.currentStage === 'idle') {
    choiceArea = `
      <div class="choice-area fade-in">
        <button class="confirm-btn" id="start-change">开始此爻</button>
      </div>
    `;
  } else if (state.currentStage === 'line_result') {
    const isLastLine = state.currentLine === 5;
    choiceArea = `
      <div class="choice-area fade-in">
        <div class="step-result">此爻为 <span class="val">${LINE_VALUE_NAMES[state.lastChange!.totalAfter / 4]}</span></div>
        <button class="confirm-btn" id="next-line">${isLastLine ? '成卦，查看结果' : `进入${LINE_POSITION_NAMES[state.currentLine + 1]}爻`}</button>
      </div>
    `;
  }

  // 已完成爻的预览
  let completedLines = '';
  if (state.lines.length > 0) {
    completedLines = '<div class="najia-info" style="margin-top:2rem;">';
    const lineSyms = ['初','二','三','四','五','上'];
    for (let i = state.lines.length - 1; i >= 0; i--) {
      const l = state.lines[i];
      const isYang = l.yinYang === '阳';
      completedLines += `<div class="najia-item"><div style="color:${l.isChanging ? 'var(--gold)' : 'var(--text-secondary)'};font-size:0.9rem;">${isYang ? '━━━' : '┈ ┈'}</div><div class="branch">${lineSyms[i]}</div><div class="relation">${l.lineType}</div></div>`;
    }
    completedLines += '</div>';
  }

  return `
    <div class="divination-header">
      <div class="progress-bar-wrap"><div class="progress-bar" style="width:${progress}%"></div></div>
      <div class="progress-indicator">${dots.join('')}</div>
      <div class="progress-label">${instruction.label}</div>
      <div class="progress-step">所问：${escapeHtml(state.question.slice(0, 30))}${state.question.length > 30 ? '…' : ''}</div>
    </div>
    <div class="instruction-text">${instruction.hint}</div>
    ${stalks}
    ${choiceArea}
    ${completedLines}
    <div style="text-align:center;margin-top:2rem;">
      <span class="settings-link" id="abort-div" style="font-size:0.75rem;">放弃此次占筮</span>
    </div>
  `;
}

function renderNajiaTable(lines: Line[], hex: any): string {
  const posNames = ['初', '二', '三', '四', '五', '上'];
  const worldLine = hex.worldLine;
  const responseLine = hex.responseLine;
  let html = `<div class="najia-table"><table><tbody>`;

  for (let i = 5; i >= 0; i--) {
    const l = lines[i];
    const isYang = l.yinYang === '阳';
    const isWorld = i === worldLine;
    const isResponse = i === responseLine;
    const shiying = isWorld ? '世' : isResponse ? '应' : '';
    const mark = l.isChanging ? '○' : '';
    const stem = (l as any).heavenlyStem || '';
    const branch = (l as any).earthlyBranch || '';
    const relation = (l as any).sixRelation || '';

    html += `<tr class="${l.isChanging ? 'changing' : ''} ${isWorld ? 'world' : ''} ${isResponse ? 'response' : ''}">`;
    html += `<td class="pos">${posNames[i]}</td>`;
    html += `<td class="yao ${isYang ? 'yang' : 'yin'}">${isYang ? '━━━━━' : '┈ ┈ ┈'}</td>`;
    html += `<td class="mark">${mark}</td>`;
    html += `<td class="ganzhi">${stem}${branch}</td>`;
    html += `<td class="relation">${relation}</td>`;
    html += `<td class="shiying">${shiying}</td>`;
    html += `</tr>`;
  }

  html += `</tbody></table>`;
  html += `<div class="najia-footer">${hex.palace || ''}${hex.palaceElement ? '（' + hex.palaceElement + '）' : ''}</div>`;
  html += `</div>`;
  return html;
}

function renderResult(): string {
  if (state.isLoading || !state.result) {
    return `
      <div class="loading-state">
        <div class="loading-spinner"></div>
        <div class="loading-text">正在推演卦象…</div>
      </div>
    `;
  }

  const { originalHexagram, changedHexagram, lines, changingLines, judgmentMethod, primaryText } = state.result;
  const origTri = getHexagramTrigrams(originalHexagram);

  let changedSection = '';
  if (changedHexagram) {
    const chgTri = getHexagramTrigrams(changedHexagram);
    changedSection = `
      <div class="arrow-between">→</div>
      <div class="hexagram-card changed">
        <div class="label">之卦（变卦）</div>
        ${renderHexagramSVG(lines.map((l) => {
          if (l.isChanging) return { ...l, yinYang: l.yinYang === '阳' ? '阴' : '阳' } as Line;
          return l;
        }), 80, 120)}
        <div class="hexagram-name">${changedHexagram.chineseName}</div>
        <div class="hexagram-trigrams">${chgTri.upper.symbol} ${chgTri.upper.name}${chgTri.lower.name} ${chgTri.lower.symbol}</div>
      </div>
    `;
  }

  let readingSection = '';
  if (state.reading) {
    const r = state.reading;
    readingSection = `
      <div class="reading-section">
        <h3>卦辞要义</h3>
        <div class="classical-text">
          <div class="orig">${originalHexagram.judgment}</div>
          <div class="mod">${r.judgment}</div>
        </div>
      </div>
      ${changingLines.length > 0 ? `
      <div class="reading-section">
        <h3>动爻辞义</h3>
        <div class="classical-text">
          <div class="mod">${r.changingLineTexts.replace(/\n/g, '<br>')}</div>
        </div>
      </div>` : ''}
      <div class="reading-section">
        <h3>义理解析</h3>
        <p>${r.analysis}</p>
      </div>
      <div class="reading-section">
        <h3>行动建议</h3>
        <ul class="advice-list">
          ${r.advice.split(/\n/).filter(s => s.trim()).map(s => `<li>${s.replace(/^\d+\.\s*/, '').replace(/^○\s*/, '')}</li>`).join('')}
        </ul>
      </div>
      <div class="reading-section">
        <h3>注意事项</h3>
        <div class="cautions-box"><p>${r.cautions}</p></div>
      </div>
      <div class="disclaimer">${r.disclaimer}</div>
    `;
  }

  const lineLegend = `
    <div class="line-legend">
      <div class="legend-item"><div class="legend-line"></div><span>阳爻</span></div>
      <div class="legend-item"><div class="legend-line broken"></div><span>阴爻</span></div>
      <div class="legend-item"><div style="width:12px;height:12px;border-radius:50%;border:1.5px solid var(--gold);display:inline-block;"></div><span>动爻</span></div>
    </div>
  `;

  return `
    <div class="result-header">
      <div class="title">${originalHexagram.chineseName}${changedHexagram ? ' · 之 ' + changedHexagram.chineseName : ''}</div>
      <div class="subtitle">第${originalHexagram.number}卦 ${origTri.upper.nature}${origTri.lower.nature}${originalHexagram.chineseName}${changingLines.length > 0 ? ` · ${changingLines.length}爻动` : ' · 静卦'}</div>
    </div>
    ${lineLegend}
    <div class="hexagram-display">
      <div class="hexagram-card">
        <div class="label">本卦</div>
        ${renderHexagramSVG(lines, 90, 130)}
        <div class="hexagram-name">${originalHexagram.chineseName}</div>
        <div class="hexagram-trigrams">${origTri.upper.symbol} ${origTri.upper.name}${origTri.lower.name} ${origTri.lower.symbol}</div>
      </div>
      ${changedSection}
    </div>
    ${renderNajiaTable(lines, originalHexagram)}
    <div class="judgment-method">
      <div class="method-label">断卦依据</div>
      <div class="method-text">${judgmentMethod}</div>
      <div style="margin-top:0.8rem;padding-top:0.8rem;border-top:1px dashed var(--ink-light);font-size:0.85rem;color:var(--text-dim);line-height:2;white-space:pre-wrap;">${primaryText}</div>
    </div>
    ${readingSection || '<div class="loading-state"><div class="loading-spinner"></div><div class="loading-text">AI解卦中…</div></div>'}
    <div class="action-buttons">
      <button class="btn-secondary" id="restart-btn">再占一卦</button>
      <button class="btn-secondary" id="view-classic">查看经文原文</button>
    </div>
  `;
}

// ============ 事件绑定与状态流转 ============

function bindEvents() {
  // 首页事件
  const textarea = document.getElementById('question-input') as HTMLTextAreaElement;
  if (textarea) {
    textarea.addEventListener('input', () => {
      state.question = textarea.value;
      const count = document.getElementById('char-count');
      if (count) count.textContent = String(state.question.length);
      const btn = document.getElementById('start-btn') as HTMLButtonElement;
      if (btn) btn.disabled = state.question.trim().length < 2;
    });
  }

  const startBtn = document.getElementById('start-btn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (state.question.trim().length < 2) return;
      startDivination();
    });
  }

  const settingsLink = document.getElementById('settings-link');
  if (settingsLink) {
    settingsLink.addEventListener('click', () => {
      state.screen = 'settings';
      render();
    });
  }

  const abortBtn = document.getElementById('abort-div');
  if (abortBtn) {
    abortBtn.addEventListener('click', () => {
      if (confirm('确定放弃此次占筮？')) {
        resetDivination();
        state.screen = 'home';
        render();
      }
    });
  }

  // 设置页事件
  const cfgSave = document.getElementById('cfg-save');
  if (cfgSave) {
    cfgSave.addEventListener('click', () => {
      const key = (document.getElementById('cfg-key') as HTMLInputElement).value.trim();
      const url = (document.getElementById('cfg-url') as HTMLInputElement).value.trim();
      const model = (document.getElementById('cfg-model') as HTMLInputElement).value.trim();
      saveConfig({ apiKey: key, baseURL: url, model });
      alert('设置已保存');
      state.screen = 'home';
      render();
    });
  }

  const cfgBack = document.getElementById('cfg-back');
  if (cfgBack) {
    cfgBack.addEventListener('click', () => {
      state.screen = 'home';
      render();
    });
  }

  // 起卦页事件
  bindDivinationEvents();

  // 结果页事件
  const restartBtn = document.getElementById('restart-btn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      resetDivination();
      state.screen = 'home';
      render();
    });
  }

  const viewClassic = document.getElementById('view-classic');
  if (viewClassic && state.result) {
    viewClassic.addEventListener('click', () => {
      showClassicText();
    });
  }
}

function bindDivinationEvents() {
  const startChange = document.getElementById('start-change');
  if (startChange) {
    startChange.addEventListener('click', () => {
      state.currentStage = 'fener';
      render();
    });
  }

  const confirmFener = document.getElementById('confirm-fener');
  if (confirmFener) {
    confirmFener.addEventListener('click', () => {
      state.currentStage = 'guayi';
      // 生成本次变的分堆数据（仅用于可视化）
      const N = state.totalStalks;
      const leftEst = Math.floor(N * (0.4 + Math.random() * 0.2));
      const rightEst = N - leftEst;
      state.lastChange = {
        changeIndex: state.currentChange,
        totalBefore: N,
        leftCount: leftEst,
        rightCount: rightEst,
        hangOne: 0,
        leftRemainder: 0,
        rightRemainder: 0,
        remainderTotal: 0,
        totalAfter: 0,
      };
      render();
    });
  }

  const confirmGuayi = document.getElementById('confirm-guayi');
  if (confirmGuayi && state.lastChange) {
    confirmGuayi.addEventListener('click', () => {
      state.lastChange!.hangOne = 1;
      state.currentStage = 'diesi_left';
      render();
    });
  }

  const choiceBtns = document.querySelectorAll('.choice-btn[data-choice]');
  choiceBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const choice = parseInt((btn as HTMLElement).dataset.choice || '1');
      handleLeftRemainderChoice(choice);
    });
  });

  const confirmRight = document.getElementById('confirm-right');
  if (confirmRight) {
    confirmRight.addEventListener('click', () => {
      state.currentStage = 'guiqi';
      // 计算右余数和最终结果
      const N = state.totalStalks;
      const r1 = state.lastChange!.leftRemainder;
      // 用performChange计算完整结果
      const result = performChange(N, r1);
      state.lastChange = { ...result, changeIndex: state.currentChange };
      state.totalStalks = result.totalAfter;
      render();
    });
  }

  const confirmGuiqi = document.getElementById('confirm-guiqi');
  if (confirmGuiqi) {
    confirmGuiqi.addEventListener('click', () => {
      const isLastChange = state.currentChange === 2;
      if (isLastChange) {
        state.currentStage = 'line_result';
        render();
      } else {
        state.currentChange++;
        state.currentStage = 'fener';
        state.lastChange = null;
        render();
      }
    });
  }

  const nextLine = document.getElementById('next-line');
  if (nextLine) {
    nextLine.addEventListener('click', () => {
      finishLine();
    });
  }
}

function handleLeftRemainderChoice(r1: number) {
  if (!state.lastChange) return;
  state.lastChange.leftRemainder = r1;
  state.currentStage = 'diesi_right';
  render();
}

function finishLine() {
  // 收集三变的左余数来计算此爻
  // 由于我们的状态管理简化了，我们直接用performChange在最后一变反推
  // 更准确的方式是在每次选择时记录。让我修复这个逻辑：
  // 实际上，我们需要重新梳理状态管理。让我用一个更简单的方式：
  // 在三变中逐步执行performLine需要的三次选择，但我们是分步引导用户。
  // 所以我们需要累计用户的三次左余数选择。

  // 简化处理：直接根据三次totalAfter值计算爻值
  // 但我们已经在performChange中计算了totalAfter，让我用另一种方式：

  // 实际上，state.lastChange(第三变)的totalAfter/4就是爻值
  if (state.lastChange) {
    const value = state.lastChange.totalAfter / 4;
    const v = value as 6 | 7 | 8 | 9;
    const isChanging = v === 6 || v === 9;
    const yinYang = v === 7 || v === 9 ? '阳' : '阴';
    const lineType: Record<number, string> = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };

    const line: Line = {
      position: state.currentLine as 0 | 1 | 2 | 3 | 4 | 5,
      value: v,
      isChanging,
      yinYang,
      lineType: lineType[v] as any,
    };
    state.lines.push(line);
  }

  if (state.currentLine === 5) {
    // 六爻完成，成卦
    completeHexagram();
  } else {
    state.currentLine++;
    state.currentChange = 0;
    state.currentStage = 'idle';
    state.totalStalks = 49;
    state.lastChange = null;
    state.changeHistory = [];
    render();
  }
}

function startDivination() {
  resetDivination();
  state.screen = 'divining';
  state.currentStage = 'idle';
  render();
}

function resetDivination() {
  state.lines = [];
  state.currentLine = 0;
  state.currentChange = 0;
  state.currentStage = 'idle';
  state.changeHistory = [];
  state.totalStalks = 49;
  state.lastChange = null;
  state.result = null;
  state.reading = null;
  state.isLoading = false;
}

async function completeHexagram() {
  try {
    state.screen = 'result';
    state.isLoading = true;
    render();

    const linesCopy = [...state.lines];
    const origBinary = linesCopy.map(l => l.yinYang === '阳' ? 1 : 0) as [number, number, number, number, number, number];
    const origHex = getHexagramByLines(origBinary);
    const najiaLines = assignNajia(origHex, linesCopy);

    state.result = buildHexagramResult(najiaLines, state.question);
    state.isLoading = false;
    render();

    try {
      const reading = await callLLM({
        question: state.question,
        result: state.result,
      });
      state.reading = reading;
    } catch (e) {
      console.error('AI解卦失败，使用离线解读:', e);
    }

    render();
  } catch (e) {
    console.error('成卦失败:', e);
    state.isLoading = false;
    state.screen = 'divining';
    state.currentStage = 'idle';
    alert('成卦过程出现错误，请重试。');
    render();
  }
}

function showClassicText() {
  if (!state.result) return;
  const { originalHexagram, changedHexagram } = state.result;
  let text = `【${originalHexagram.chineseName}】\n\n卦辞：${originalHexagram.judgment}\n\n彖曰：${originalHexagram.tuan}\n\n象曰：${originalHexagram.xiang}\n\n`;
  for (let i = 0; i < 6; i++) {
    text += `${originalHexagram.lines[i].text}\n${originalHexagram.lines[i].xiang}\n\n`;
  }
  if (originalHexagram.wenyan) {
    text += `文言曰：${originalHexagram.wenyan}\n\n`;
  }
  if (changedHexagram) {
    text += `\n【之卦 ${changedHexagram.chineseName}】\n\n卦辞：${changedHexagram.judgment}\n\n彖曰：${changedHexagram.tuan}\n\n象曰：${changedHexagram.xiang}\n`;
  }
  alert(text);
}

function escapeHtml(s: string): string {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

// ============ 初始化 ============

export function init() {
  render();
}

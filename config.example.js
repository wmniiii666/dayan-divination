/**
 * 大衍筮法 - API 配置文件（模板）
 *
 * 使用方法：
 * 1. 复制本文件为 config.js（与本文件同目录）
 * 2. 将下方占位符替换为你自己的 API Key 等信息
 * 3. config.js 已在 .gitignore 中，不会被提交到 GitHub
 *
 * 如果不配置 API Key，应用会自动使用内置离线解卦模式，
 * 你也可以在页面内点击 "API设置" 进行配置（存储在浏览器本地）。
 */
window.__DIVINATION_CONFIG__ = {
  // 火山引擎·方舟（豆包）API Key
  // 获取地址：https://console.volcengine.com/ark
  apiKey: '在这里填入你的API Key',

  // API Base URL（火山引擎方舟默认地址，兼容OpenAI格式）
  // 如果你使用其他兼容OpenAI格式的服务（如DeepSeek、通义千问等），修改此处即可
  baseURL: 'https://ark.cn-beijing.volces.com/api/v3',

  // 模型名称
  // 火山引擎：填你创建的推理接入点ID（如 ep-2024xxxxx-xxxxx）或模型名
  // 其他平台：填对应的模型名（如 deepseek-chat、qwen-plus 等）
  model: 'doubao-pro-32k',
};

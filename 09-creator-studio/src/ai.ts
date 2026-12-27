// 可选 AI 接口模块（预留）
// 默认不启用：基础功能全部由本地模板规则完成，无需任何 API 密钥。
// 如需接入真实 AI，请自建后端代理服务（密钥只放服务器环境变量，禁止写入前端代码），
// 前端只调用你自己的代理地址，例如 POST /api/ai/generate { prompt } -> { text }。
export interface AiConfig { enabled: boolean; proxyUrl: string }
export const defaultAiConfig: AiConfig = { enabled: false, proxyUrl: '' };

export async function aiGenerate(config: AiConfig, prompt: string): Promise<string> {
  if (!config.enabled || !config.proxyUrl) {
    throw new Error('AI 接口未启用：当前使用本地模板生成。如需接入，请配置后端代理地址。');
  }
  const res = await fetch(config.proxyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) throw new Error(`AI 代理请求失败：${res.status}`);
  const data = (await res.json()) as { text?: string };
  return data.text ?? '';
}

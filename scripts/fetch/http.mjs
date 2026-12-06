/**
 * 抓取用 HTTP 客户端：GET JSON，带常规 UA、单次重试、超时。
 * 连续失败由调用方按「失败 2 次即停止」处理。
 */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120';
const TIMEOUT_MS = 15_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {string} url
 * @returns {Promise<any>}
 */
export async function getJson(url) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt === 0) await sleep(800);
    }
  }
  throw new Error(`请求失败：${url}\n${lastError?.message ?? '未知错误'}`);
}

export { sleep };

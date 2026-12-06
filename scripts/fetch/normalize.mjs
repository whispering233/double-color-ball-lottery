/**
 * 归一化：把中彩网原始记录转成数据模型记录。
 * 字段与缺失语义见 docs/db/10-db-draws.md。
 */

const PRIZE_NAMES = ['一等奖', '二等奖', '三等奖', '四等奖', '五等奖', '六等奖'];

/**
 * 从「奖池累计：1,202,681,238元」这类文本里取整数。
 * @param {string | undefined} text
 * @returns {number | null}
 */
function parseAmount(text) {
  if (typeof text !== 'string') return null;
  const digits = text.replace(/[^0-9]/g, '');
  if (digits === '') return null;
  return Number(digits);
}

/**
 * 按期号归一：5 位补 20 前缀，返回 7 位字符串。
 * @param {string} issue
 * @returns {string}
 */
export function normalizeIssue(issue) {
  const raw = String(issue).trim();
  if (/^\d{5}$/.test(raw)) return `20${raw}`;
  if (/^\d{7}$/.test(raw)) return raw;
  throw new Error(`非法期号：${issue}`);
}

/**
 * 把 YYYY/MM/DD 转成 YYYY-MM-DD。
 * @param {string} date
 * @returns {string}
 */
function normalizeDate(date) {
  const value = String(date).trim().split(' ')[0].replace(/\//g, '-');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`非法日期：${date}`);
  return value;
}

/**
 * @param {any} raw 中彩网 dataList 元素
 * @returns {{issue: string, date: string, red: number[], blue: number, sales: number|null, pool: number|null, prizes: number[][]|null, sixthBonusExtra: number[]|null, awardEnd: string|null, partial: boolean}}
 */
export function normalizeRecord(raw) {
  const issue = normalizeIssue(raw.kjIssue);
  const date = normalizeDate(raw.kjdate);

  const red = String(raw.kjznum)
    .trim()
    .split(/\s+/)
    .map(Number)
    .sort((a, b) => a - b);
  if (red.length !== 6 || new Set(red).size !== 6) {
    throw new Error(`${issue} 红球异常：${raw.kjznum}`);
  }
  if (red.some((n) => !Number.isInteger(n) || n < 1 || n > 33)) {
    throw new Error(`${issue} 红球越界：${raw.kjznum}`);
  }

  const blue = Number(raw.kjtnum);
  if (!Number.isInteger(blue) || blue < 1 || blue > 16) {
    throw new Error(`${issue} 蓝球异常：${raw.kjtnum}`);
  }

  const list = Array.isArray(raw.mlist) ? raw.mlist : [];
  const salesText = list.find((item) => item.mname?.startsWith('本期销量'))?.mname;
  const poolText = list.find((item) => item.mname?.startsWith('奖池累计'))?.mname;
  const sales = parseAmount(salesText);
  const rawPool = parseAmount(poolText);

  const bonus = Array.isArray(raw.bonus) ? raw.bonus : [];
  const prizes = PRIZE_NAMES.map((name) => {
    const hit = bonus.find((item) => item.zname === name);
    if (!hit) return null;
    return [Number(hit.znum) || 0, Number(hit.money) || 0];
  });

  const extraHit = bonus.find((item) => String(item.zname).includes('翻番'));
  const sixthBonusExtra = extraHit
    ? [Number(extraHit.znum) || 0, Number(extraHit.money) || 0]
    : null;

  // 早期期次把奖池与奖级写成占位 0：整体置 null 并标记 partial
  const allPrizeZero = prizes.every((item) => item === null || item[0] === 0);
  const missingPrizeData = (sales ?? 0) > 0 && rawPool === 0 && allPrizeZero;

  const awardEnd = raw.awardEndDesc
    ? normalizeDate(raw.awardEndDesc)
    : null;

  return {
    issue,
    date,
    red,
    blue,
    sales: missingPrizeData ? null : (sales ?? null),
    pool: missingPrizeData ? null : (rawPool ?? null),
    prizes: missingPrizeData ? null : (prizes.some((item) => item === null) ? null : prizes),
    sixthBonusExtra,
    awardEnd,
    partial: missingPrizeData,
  };
}

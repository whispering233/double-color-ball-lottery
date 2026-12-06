/**
 * 确定性伪随机源：单文件的小型非线性同余发生器，禁止 Math.random。
 *
 * 递推为二次同余 x' = (2x² + x + 3) mod 2³²，乘法用 Math.imul 保持 32 位整数精确；
 * 输出取 x / 2³²，落在 [0, 1)。种子先经乘法散列，避免相邻小种子产生相邻随机流。
 */

/** 合法种子区间（两端闭） */
export const SEED_MIN = 1;
export const SEED_MAX = 2147483646;

/** 抽样只依赖 nextFloat，便于替换实现 */
export interface Rng {
  /** [0, 1) 均匀分布 */
  nextFloat(): number;
}

const TWO_POWER_32 = 4294967296;

/** 散列种子：小整数种子也能得到彼此无关的初始状态 */
function hashSeed(seed: number): number {
  let mixed = Math.imul(seed ^ 0x5bf03635, 2246822519) >>> 0;
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x27d4eb2d) >>> 0;
  return mixed ^ (mixed >>> 13);
}

/** 把任意输入夹到种子区间；非有限数按 SEED_MIN 处理 */
export function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) return SEED_MIN;
  const value = Math.trunc(seed);
  if (value < SEED_MIN) return SEED_MIN;
  if (value > SEED_MAX) return SEED_MAX;
  return value;
}

export function createRng(seed: number): Rng {
  let state = hashSeed(normalizeSeed(seed));
  return {
    nextFloat() {
      const square = Math.imul(state, state);
      state = (Math.imul(2, square) + state + 3) >>> 0;
      return state / TWO_POWER_32;
    },
  };
}

/** 生成一个新种子：时间戳低位散列后落入合法区间 */
export function freshSeed(): number {
  const stamp = Date.now() >>> 0;
  const mixed = Math.imul(stamp ^ 0x9e3779b9, 2246822519) >>> 0;
  return (mixed % SEED_MAX) + SEED_MIN;
}

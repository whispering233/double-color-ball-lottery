import type {
  BaguaRingEntry,
  Hexagram,
  HexagramLines,
  Trigram,
  TrigramLines,
} from './types';

const TRIGRAM_NAMES = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'] as const;

const TRIGRAM_LINES: readonly TrigramLines[] = [
  [1, 1, 1],
  [1, 1, 0],
  [1, 0, 1],
  [1, 0, 0],
  [0, 1, 1],
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, 0],
];

const XIANTIAN_DIRECTIONS = ['南', '东南', '东', '东北', '西南', '西', '西北', '北'] as const;
const HOUTIAN_DIRECTIONS = ['西北', '西', '南', '东', '东南', '北', '东北', '西南'] as const;

export const TRIGRAMS: readonly Trigram[] = TRIGRAM_NAMES.map((name, index) => ({
  name,
  lines: [...TRIGRAM_LINES[index]] as TrigramLines,
  xiantianDirection: XIANTIAN_DIRECTIONS[index],
  houtianDirection: HOUTIAN_DIRECTIONS[index],
}));

/** 文王卦序：[卦名, 上卦, 下卦] */
const KING_WEN_SOURCE: readonly (readonly [string, string, string])[] = [
  ['乾', '乾', '乾'], ['坤', '坤', '坤'], ['屯', '坎', '震'], ['蒙', '艮', '坎'],
  ['需', '坎', '乾'], ['讼', '乾', '坎'], ['师', '坤', '坎'], ['比', '坎', '坤'],
  ['小畜', '巽', '乾'], ['履', '乾', '兑'], ['泰', '坤', '乾'], ['否', '乾', '坤'],
  ['同人', '乾', '离'], ['大有', '离', '乾'], ['谦', '坤', '艮'], ['豫', '震', '坤'],
  ['随', '兑', '震'], ['蛊', '艮', '巽'], ['临', '坤', '兑'], ['观', '巽', '坤'],
  ['噬嗑', '离', '震'], ['贲', '艮', '离'], ['剥', '艮', '坤'], ['复', '坤', '震'],
  ['无妄', '乾', '震'], ['大畜', '艮', '乾'], ['颐', '艮', '震'], ['大过', '兑', '巽'],
  ['坎', '坎', '坎'], ['离', '离', '离'], ['咸', '兑', '艮'], ['恒', '震', '巽'],
  ['遯', '乾', '艮'], ['大壮', '震', '乾'], ['晋', '离', '坤'], ['明夷', '坤', '离'],
  ['家人', '巽', '离'], ['睽', '离', '兑'], ['蹇', '坎', '艮'], ['解', '震', '坎'],
  ['损', '艮', '兑'], ['益', '巽', '震'], ['夬', '兑', '乾'], ['姤', '乾', '巽'],
  ['萃', '兑', '坤'], ['升', '坤', '巽'], ['困', '兑', '坎'], ['井', '坎', '巽'],
  ['革', '兑', '离'], ['鼎', '离', '巽'], ['震', '震', '震'], ['艮', '艮', '艮'],
  ['渐', '巽', '艮'], ['归妹', '震', '兑'], ['丰', '震', '离'], ['旅', '离', '艮'],
  ['巽', '巽', '巽'], ['兑', '兑', '兑'], ['涣', '巽', '坎'], ['节', '坎', '兑'],
  ['中孚', '巽', '兑'], ['小过', '震', '艮'], ['既济', '坎', '离'], ['未济', '离', '坎'],
];

function findTrigram(name: string): Trigram {
  const found = TRIGRAMS.find((item) => item.name === name);
  if (found === undefined) throw new Error(`未知八卦：${name}`);
  return found;
}

export const HEXAGRAMS: readonly Hexagram[] = KING_WEN_SOURCE.map(([name, upper, lower], index) => ({
  number: index + 1,
  name,
  upper,
  lower,
  lines: [...findTrigram(lower).lines, ...findTrigram(upper).lines] as HexagramLines,
}));

/** 文王卦序第 x 卦（x ∈ [1, 64]） */
export function hexagramByNumber(number: number): Hexagram {
  const found = Number.isInteger(number) ? HEXAGRAMS[number - 1] : undefined;
  if (found === undefined) throw new Error(`非法卦号：${number}`);
  return found;
}

/** 后天八卦盘：上北下南，自顶部顺时针（坎北 → 艮东北 → 震东 → 巽东南 → 离南 → 坤西南 → 兑西 → 乾西北） */
export const LATER_HEAVEN_RING: readonly BaguaRingEntry[] = ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'].map(
  (name) => {
    const item = findTrigram(name);
    return { name, direction: item.houtianDirection, lines: item.lines };
  },
);

export function selfCheck(): string[] {
  const errors: string[] = [];

  if (HEXAGRAMS.length !== 64) errors.push(`卦数量不是 64：${HEXAGRAMS.length}`);
  const numbers = new Set(HEXAGRAMS.map((item) => item.number));
  if (numbers.size !== 64) errors.push('文王卦序不唯一');
  HEXAGRAMS.forEach((item, index) => {
    if (item.number !== index + 1) errors.push(`${item.name} 卦号不连续`);
    if (item.lines.length !== 6) errors.push(`${item.name} 爻数不是 6`);
    if (item.lines.some((line) => line !== 0 && line !== 1)) errors.push(`${item.name} 含非法爻`);
  });

  if (TRIGRAMS.length !== 8) errors.push(`八卦数量不是 8：${TRIGRAMS.length}`);
  const trigramNames = new Set(TRIGRAMS.map((item) => item.name));
  if (trigramNames.size !== 8) errors.push('八卦名称不唯一');
  for (const item of TRIGRAMS) {
    if (item.lines.length !== 3) errors.push(`${item.name} 爻数不是 3`);
    if (!item.xiantianDirection || !item.houtianDirection) errors.push(`${item.name} 缺少方位`);
  }

  if (LATER_HEAVEN_RING.length !== 8) errors.push('后天八卦环不是 8 项');
  if (new Set(LATER_HEAVEN_RING.map((item) => item.name)).size !== 8) errors.push('后天八卦环重复');
  for (const entry of LATER_HEAVEN_RING) {
    const trigram = TRIGRAMS.find((item) => item.name === entry.name);
    if (trigram === undefined) errors.push(`后天八卦环含未知卦：${entry.name}`);
    else if (trigram.houtianDirection !== entry.direction) errors.push(`${entry.name} 后天方位不一致`);
  }

  return errors;
}

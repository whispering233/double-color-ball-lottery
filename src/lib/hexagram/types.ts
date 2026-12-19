/** 爻：1 阳、0 阴；数组一律自下而上（index 0 = 初爻） */
export type Line = 0 | 1;

export type TrigramLines = [Line, Line, Line];
export type HexagramLines = [Line, Line, Line, Line, Line, Line];

export interface Hexagram {
  /** 文王卦序：1 乾 … 64 未济 */
  number: number;
  name: string;
  upper: string;
  lower: string;
  /** 自下而上六爻：下卦三爻 + 上卦三爻 */
  lines: HexagramLines;
}

export interface Trigram {
  name: string;
  lines: TrigramLines;
  xiantianDirection: string;
  houtianDirection: string;
}

/** 后天八卦盘按上北下南、自顶顺时针排列的一项 */
export interface BaguaRingEntry {
  name: string;
  direction: string;
  lines: TrigramLines;
}

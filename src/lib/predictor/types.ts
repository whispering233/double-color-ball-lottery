import type { Hexagram } from '../hexagram/types';

/** 返回 [0, 1) 随机数的随机源；默认 Math.random，可注入固定序列便于测试 */
export type RandomSource = () => number;

/** 预测算法所需的最小开奖记录形状（按期号升序） */
export interface PredictDraw {
  red: readonly number[];
  blue: number;
}

export type PeriodRatio = 0.25 | 0.5 | 0.75 | 1;

export interface PeriodSpec {
  ratio: PeriodRatio;
  label: string;
  name: string;
}

export interface PeriodPrediction {
  kind: 'period';
  name: string;
  ratio: PeriodRatio;
  /** 实际参与统计的最新期数 = floor(N × ratio)（100% 时为 N） */
  sampleSize: number;
  red: number[];
  blue: number;
}

export interface ZhouyiPrediction {
  kind: 'zhouyi';
  name: string;
  red: number[];
  blue: number;
  /** x ∈ [1,64] 对应的文王卦序第 x 卦 */
  hexagram: Hexagram;
}

export type PredictionNote = PeriodPrediction | ZhouyiPrediction;

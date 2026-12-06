/** 预测器的公共类型。口径见 docs/design/30-predictor.md「五套策略」。 */

/** 五套策略的代号，顺序即界面展示顺序 */
export type StrategyCode = 'random' | 'freq' | 'gap' | 'balance' | 'ewma';

/** 权重计算所需的最小开奖记录形状 */
export interface RedBlueDraw {
  red: number[];
  blue: number;
}

/** 一段窗口内的号码序列（按期次升序，每项是该期出现的号码） */
export interface WindowSeries {
  red: number[][];
  blue: number[][];
}

/** 加权抽号用的权重，下标 0 对应号码 1，已含平滑项 α */
export interface Weights {
  red: number[];
  blue: number[];
}

/** 一注号码 */
export interface Ticket {
  /** 升序、互异的 6 个红球（1–33） */
  red: number[];
  /** 蓝球（1–16） */
  blue: number;
  strategy: StrategyCode;
}

export interface Strategy {
  code: StrategyCode;
  name: string;
  /** 该策略在当前窗口下的红/蓝权重 */
  weights(series: WindowSeries): Weights;
  /** 结构约束；返回 false 时重新抽一注 */
  accept?(red: number[]): boolean;
}

export interface GenerateInput {
  strategy: StrategyCode;
  series: WindowSeries;
  /** 注数，1–10 */
  count: number;
  seed: number;
}

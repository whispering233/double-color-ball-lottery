import { describe, expect, it } from 'vitest';
import { generatePredictions } from '../../src/lib/predictor';
import type { PredictDraw } from '../../src/lib/predictor';
import { predictionSummary, ticketText } from '../../src/views/prediction/summary';

function makeDraws(count: number): PredictDraw[] {
  return Array.from({ length: count }, (_, index) => {
    const base = index % 28;
    return {
      red: [base + 1, base + 2, base + 3, base + 4, base + 5, base + 6],
      blue: (index % 16) + 1,
    };
  });
}

describe('预测结果文本摘要', () => {
  it('单注文本补零并带红蓝球标注', () => {
    expect(ticketText({ red: [1, 2, 3, 4, 5, 6], blue: 7 })).toBe(
      '红球 01 02 03 04 05 06，蓝球 07',
    );
  });

  it('五注摘要包含注名、号码与第 5 注卦名卦号', () => {
    const notes = generatePredictions(makeDraws(100), () => 0);
    const summary = predictionSummary(notes);
    expect(summary).toContain('已生成 5 注预测');
    expect(summary).toContain('全时段预测：红球');
    expect(summary).toContain('近75%时段预测：红球');
    expect(summary).toContain('近50%时段预测：红球');
    expect(summary).toContain('近25%时段预测：红球');
    expect(summary).toContain('周易卦数预测（第 1 卦 乾）');
  });

  it('空结果返回空串', () => {
    expect(predictionSummary([])).toBe('');
  });
});

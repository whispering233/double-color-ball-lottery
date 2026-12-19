/** 预测结果的文本摘要：用于终态 aria-live 播报与测试。 */

import type { PredictionNote } from '../../lib/predictor';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function ticketText(note: Pick<PredictionNote, 'red' | 'blue'>): string {
  return `红球 ${note.red.map(pad).join(' ')}，蓝球 ${pad(note.blue)}`;
}

export function predictionSummary(notes: readonly PredictionNote[]): string {
  if (notes.length === 0) return '';
  const parts = notes.map((note) => {
    const label =
      note.kind === 'zhouyi'
        ? `${note.name}（第 ${note.hexagram.number} 卦 ${note.hexagram.name}）`
        : note.name;
    return `${label}：${ticketText(note)}`;
  });
  return `已生成 ${notes.length} 注预测。${parts.join('；')}`;
}

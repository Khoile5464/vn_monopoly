// Dữ liệu luật thuần, không phụ thuộc engine. Engine kiểm tra hợp lệ khi đọc (parseRules/parseBoard/parseCards).
// Game designer sửa các file JSON trong thư mục này, không sửa code.
import rulesV01 from './rules.v0_1.json';
import rulesBaseline from './rules.baseline.json';
import rulesV02 from './rules.v0_2.json';
import rulesV03 from './rules.v0_3.json';
import board from './board.json';
import cards from './cards.json';

/** Các bộ luật có sẵn, theo tên ngắn dùng ở CLI (`--rules v0.1`). */
export const rulesPresets: Record<string, unknown> = {
  'v0.1': rulesV01,
  'v0.2': rulesV02,
  'v0.3': rulesV03,
  baseline: rulesBaseline,
};
export const defaultRules: unknown = rulesV01;
export const baselineRules: unknown = rulesBaseline;
export const defaultBoard: unknown = board;
export const defaultCards: unknown = cards;

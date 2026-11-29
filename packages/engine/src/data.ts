// Kiểm tra dữ liệu luật đọc từ JSON. Engine không có thư viện ngoài nên kiểm bằng tay.
import type { BoardDef, CardsDef, RulesConfig, TileKind } from './types';

export class DataError extends Error {
  constructor(readonly problems: string[]) {
    super(`Dữ liệu luật không hợp lệ:\n- ${problems.join('\n- ')}`);
    this.name = 'DataError';
  }
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const NUMBER_KEYS: ReadonlyArray<[keyof RulesConfig, number, number, boolean]> = [
  // [khoá, min, max, phải là số nguyên]
  ['players_min', 2, 6, true],
  ['players_max', 2, 6, true],
  ['starting_cash', 0, 1e9, true],
  ['seat_bonus', 0, 1e6, true],
  ['pass_go_bonus', 0, 1e9, true],
  ['auction_min_bid_ratio', 0, 1, false],
  ['bid_timeout_sec', 5, 3600, true],
  ['buyout_base', 1, 100, false],
  ['buyout_step', 0, 100, false],
  ['house_sell_ratio', 0, 1, false],
  ['jail_fine', 0, 1e9, true],
  ['mortgage_ratio', 0, 1, false],
  ['max_rounds', 1, 10000, true],
  ['land_tax_go_passes', 0, 1000, true],
  ['land_tax_rate', 0, 1, false],
  ['asset_tax_rate', 0, 1, false],
  ['income_tax_rate', 0, 1, false],
];
const BOOL_KEYS: ReadonlyArray<keyof RulesConfig> = [
  'auction_on_decline',
  'hotel_blocks_buyout',
  'buyout_houses_scaled',
  'monopoly_rent_all',
];
const STRING_KEYS: ReadonlyArray<keyof RulesConfig> = ['rules_version', 'board_file', 'cards_file'];

export function parseRules(input: unknown): RulesConfig {
  const p: string[] = [];
  if (!isObj(input)) throw new DataError(['rules: không phải object']);
  for (const [k, min, max, int] of NUMBER_KEYS) {
    const v = input[k];
    if (typeof v !== 'number' || Number.isNaN(v)) p.push(`${k}: phải là số`);
    else if (v < min || v > max) p.push(`${k}: ${v} nằm ngoài [${min}, ${max}]`);
    else if (int && !Number.isInteger(v)) p.push(`${k}: phải là số nguyên`);
  }
  for (const k of BOOL_KEYS) if (typeof input[k] !== 'boolean') p.push(`${k}: phải là true/false`);
  for (const k of STRING_KEYS) if (typeof input[k] !== 'string') p.push(`${k}: phải là chuỗi`);
  if (input.build_mode !== 'monopoly' && input.build_mode !== 'on_landing')
    p.push('build_mode: phải là "monopoly" hoặc "on_landing"');
  if (input.income_tax_base !== 'income' && input.income_tax_base !== 'cash')
    p.push('income_tax_base: phải là "income" hoặc "cash"');
  if (p.length === 0 && (input.players_min as number) > (input.players_max as number)) {
    p.push('players_min > players_max');
  }
  if (p.length) throw new DataError(p);
  const out: Obj = {};
  for (const [k] of NUMBER_KEYS) out[k] = input[k];
  for (const k of [...BOOL_KEYS, ...STRING_KEYS, 'build_mode' as const, 'income_tax_base' as const])
    out[k] = input[k];
  return Object.freeze(out) as unknown as RulesConfig;
}

const KINDS: ReadonlySet<TileKind> = new Set<TileKind>([
  'go',
  'property',
  'station',
  'utility',
  'chance',
  'community',
  'tax',
  'jail',
  'free_parking',
  'go_to_jail',
]);

export const BOARD_SIZE = 40;
export const JAIL_INDEX = 10;

export function parseBoard(input: unknown): BoardDef {
  const p: string[] = [];
  if (!isObj(input) || !Array.isArray(input.tiles)) throw new DataError(['board: thiếu tiles[]']);
  const tiles = input.tiles as unknown[];
  if (tiles.length !== BOARD_SIZE) p.push(`board: cần ${BOARD_SIZE} ô, có ${tiles.length}`);
  tiles.forEach((t, i) => {
    if (!isObj(t)) return p.push(`ô ${i}: không phải object`);
    const kind = t.kind as TileKind;
    if (!KINDS.has(kind)) p.push(`ô ${i}: kind "${String(t.kind)}" không hợp lệ`);
    if (typeof t.id !== 'string' || typeof t.name !== 'string') p.push(`ô ${i}: thiếu id/name`);
    const rent = t.rent;
    const rentOk = (n: number) =>
      Array.isArray(rent) &&
      rent.length === n &&
      rent.every((x) => typeof x === 'number' && x >= 0);
    if (kind === 'property') {
      if (typeof t.group !== 'string') p.push(`ô ${i}: thiếu group`);
      if (typeof t.price !== 'number' || t.price <= 0) p.push(`ô ${i}: price không hợp lệ`);
      if (typeof t.houseCost !== 'number' || t.houseCost <= 0)
        p.push(`ô ${i}: houseCost không hợp lệ`);
      if (!rentOk(6)) p.push(`ô ${i}: rent phải có 6 số (0–4 nhà, khách sạn)`);
    }
    if (kind === 'station') {
      if (typeof t.price !== 'number' || t.price <= 0) p.push(`ô ${i}: price không hợp lệ`);
      if (!rentOk(4)) p.push(`ô ${i}: rent bến xe phải có 4 số`);
    }
    if (kind === 'utility') {
      if (typeof t.price !== 'number' || t.price <= 0) p.push(`ô ${i}: price không hợp lệ`);
      if (!rentOk(2)) p.push(`ô ${i}: rent công ty phải có 2 số (hệ số xúc xắc)`);
    }
    if (kind === 'tax' && (typeof t.amount !== 'number' || t.amount < 0))
      p.push(`ô ${i}: thiếu amount`);
    return undefined;
  });
  const t0 = tiles[0];
  const tj = tiles[JAIL_INDEX];
  if (isObj(t0) && t0.kind !== 'go') p.push('ô 0 phải là go');
  if (isObj(tj) && tj.kind !== 'jail') p.push(`ô ${JAIL_INDEX} phải là jail`);
  if (p.length) throw new DataError(p);
  return deepFreeze(input) as unknown as BoardDef;
}

const EFFECTS = new Set([
  'advance_to',
  'advance_to_nearest',
  'move_by',
  'collect',
  'pay',
  'pay_each_player',
  'collect_from_each_player',
  'repairs',
  'go_to_jail',
  'jail_free',
  'grant_poorest',
  'tax_richest',
  'auction_cheapest',
  'advance_to_nearest_unowned',
  'pay_percent_all',
  'collect_all',
  'lottery',
]);

export function parseCards(input: unknown): CardsDef {
  const p: string[] = [];
  if (!isObj(input) || !Array.isArray(input.cards)) throw new DataError(['cards: thiếu cards[]']);
  const ids = new Set<string>();
  for (const c of input.cards as unknown[]) {
    if (!isObj(c) || typeof c.id !== 'string') {
      p.push('thẻ thiếu id');
      continue;
    }
    if (ids.has(c.id)) p.push(`thẻ ${c.id}: trùng id`);
    ids.add(c.id);
    if (c.deck !== 'chance' && c.deck !== 'community') p.push(`thẻ ${c.id}: deck không hợp lệ`);
    if (!isObj(c.effect) || !EFFECTS.has(c.effect.type as string))
      p.push(`thẻ ${c.id}: effect không hợp lệ`);
  }
  if (p.length) throw new DataError(p);
  return deepFreeze(input) as unknown as CardsDef;
}

function deepFreeze<T>(v: T): T {
  if (typeof v === 'object' && v !== null && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) deepFreeze(x);
  }
  return v;
}
